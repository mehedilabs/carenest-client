import { isAPIError } from "better-auth/api";
import { ObjectId } from "mongodb";

import { PASSWORD_POLICY_MESSAGE } from "@/lib/auth-rules";
import { auth } from "@/lib/auth";
import { mongoClient, mongoDb } from "@/lib/mongodb";
import {
  OPERATOR_APPLICATIONS_COLLECTION,
  OPERATOR_APPLICATION_STATUS_PENDING,
  type RegistrationPayload,
  type RegistrationResult,
} from "@/lib/registration-rules";

const USER_COLLECTION = "user";
const ACCOUNT_COLLECTION = "account";
const SESSION_COLLECTION = "session";

const EMAIL_IN_USE_MESSAGE =
  "An account with this email already exists. Try logging in instead.";
const GENERIC_REGISTRATION_ERROR =
  "We couldn't create your account right now. Please try again.";
const OPERATOR_FINALIZE_ERROR =
  "We couldn't complete your Doctor / Specialist registration. Please try again.";

type AuthUserCreationResult =
  | {
      success: true;
      userId: ObjectId;
    }
  | {
      success: false;
      result: RegistrationResult;
    };

type SignUpResult = Awaited<ReturnType<typeof auth.api.signUpEmail>>;

let operatorApplicationIndexPromise: Promise<void> | null = null;

function getErrorName(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}

function getAuthErrorCode(error: unknown): string | undefined {
  if (!isAPIError(error)) {
    return undefined;
  }

  const { body } = error;

  if (
    body &&
    typeof body === "object" &&
    "code" in body &&
    typeof body.code === "string"
  ) {
    return body.code;
  }

  return undefined;
}

function isMongoObjectIdString(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

function mapAuthError(error: unknown): RegistrationResult {
  const code = getAuthErrorCode(error);

  switch (code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return {
        success: false,
        fieldErrors: { email: EMAIL_IN_USE_MESSAGE },
      };
    case "INVALID_EMAIL":
      return {
        success: false,
        fieldErrors: { email: "Enter a valid email address." },
      };
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
    case "INVALID_PASSWORD":
      return {
        success: false,
        fieldErrors: { password: PASSWORD_POLICY_MESSAGE },
      };
    default:
      console.error("[registration] Better Auth sign-up failed", {
        code,
        errorName: getErrorName(error),
      });

      return {
        success: false,
        fieldErrors: {},
        formError: GENERIC_REGISTRATION_ERROR,
      };
  }
}

async function cleanupCreatedUser(userId: ObjectId): Promise<void> {
  try {
    await mongoDb.collection(SESSION_COLLECTION).deleteMany({ userId });
    await mongoDb.collection(ACCOUNT_COLLECTION).deleteMany({ userId });
    await mongoDb
      .collection(OPERATOR_APPLICATIONS_COLLECTION)
      .deleteMany({ userId });
    await mongoDb.collection(USER_COLLECTION).deleteOne({ _id: userId });
  } catch (error) {
    console.error("[registration] Failed to clean up incomplete registration", {
      errorName: getErrorName(error),
    });
  }
}

async function ensureOperatorApplicationIndexes(): Promise<void> {
  if (!operatorApplicationIndexPromise) {
    operatorApplicationIndexPromise = mongoDb
      .collection(OPERATOR_APPLICATIONS_COLLECTION)
      .createIndex(
        { userId: 1 },
        { unique: true, name: "operatorApplication_userId_uidx" },
      )
      .then(() => undefined)
      .catch((error: unknown) => {
        operatorApplicationIndexPromise = null;
        throw error;
      });
  }

  await operatorApplicationIndexPromise;
}

async function createAuthUser(
  payload: RegistrationPayload,
): Promise<AuthUserCreationResult> {
  const existingUser = await mongoDb
    .collection(USER_COLLECTION)
    .findOne({ email: payload.email }, { projection: { _id: 1 } });

  if (existingUser) {
    return {
      success: false,
      result: {
        success: false,
        fieldErrors: { email: EMAIL_IN_USE_MESSAGE },
      },
    };
  }

  let signUpResult: SignUpResult;

  try {
    signUpResult = await auth.api.signUpEmail({
      body: {
        name: payload.fullName,
        email: payload.email,
        password: payload.password,
        ...(payload.profileImageUrl
          ? { image: payload.profileImageUrl }
          : {}),
      },
    });
  } catch (error) {
    return { success: false, result: mapAuthError(error) };
  }

  let createdUser: Record<string, unknown> | null;

  try {
    createdUser = await mongoDb
      .collection(USER_COLLECTION)
      .findOne({ email: payload.email });
  } catch (error) {
    console.error("[registration] Failed to verify created user", {
      errorName: getErrorName(error),
    });

    const returnedId = signUpResult.user.id;

    if (isMongoObjectIdString(returnedId)) {
      await cleanupCreatedUser(new ObjectId(returnedId));
    }

    return {
      success: false,
      result: {
        success: false,
        fieldErrors: {},
        formError: GENERIC_REGISTRATION_ERROR,
      },
    };
  }

  const createdUserId = createdUser?._id;

  if (
    !createdUser ||
    !(createdUserId instanceof ObjectId) ||
    createdUserId.toString() !== signUpResult.user.id
  ) {
    const existingAfterSignUp = createdUser
      ? createdUser
      : await mongoDb
          .collection(USER_COLLECTION)
          .findOne(
            { email: payload.email },
            { projection: { _id: 1 } },
          );

    if (existingAfterSignUp) {
      return {
        success: false,
        result: {
          success: false,
          fieldErrors: { email: EMAIL_IN_USE_MESSAGE },
        },
      };
    }

    console.error("[registration] Better Auth did not persist a new user");

    return {
      success: false,
      result: {
        success: false,
        fieldErrors: {},
        formError: GENERIC_REGISTRATION_ERROR,
      },
    };
  }

  return { success: true, userId: createdUserId };
}

async function finalizePatientRegistration(
  userId: ObjectId,
  payload: RegistrationPayload,
): Promise<void> {
  const now = new Date();
  const updateResult = await mongoDb.collection(USER_COLLECTION).updateOne(
    {
      _id: userId,
      role: "USER",
      operatorVerified: false,
    },
    {
      $set: {
        phone: payload.phone,
        updatedAt: now,
      },
    },
  );

  if (updateResult.matchedCount !== 1) {
    throw new Error("Patient account could not be finalized safely");
  }
}

async function finalizeOperatorRegistration(
  userId: ObjectId,
  payload: RegistrationPayload,
): Promise<void> {
  const now = new Date();
  const session = mongoClient.startSession();

  try {
    await session.withTransaction(async () => {
      const updateResult = await mongoDb
        .collection(USER_COLLECTION)
        .updateOne(
          {
            _id: userId,
            role: "USER",
            operatorVerified: false,
          },
          {
            $set: {
              role: "OPERATOR",
              operatorVerified: false,
              phone: payload.phone,
              updatedAt: now,
            },
          },
          { session },
        );

      if (updateResult.matchedCount !== 1) {
        throw new Error("Operator account could not be promoted safely");
      }

      await mongoDb.collection(OPERATOR_APPLICATIONS_COLLECTION).insertOne(
        {
          userId,
          status: OPERATOR_APPLICATION_STATUS_PENDING,
          department: payload.department,
          specialtyTitle: payload.specialtyTitle,
          bmdcLicenseNumber: payload.bmdcLicenseNumber,
          consultationFee: payload.consultationFee,
          clinicAffiliation: payload.clinicAffiliation,
          city: payload.city,
          licenseDocumentUrl: payload.licenseDocumentUrl,
          createdAt: now,
          updatedAt: now,
        },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
}

async function createRegistrationSession(
  payload: RegistrationPayload,
): Promise<boolean> {
  try {
    await auth.api.signInEmail({
      body: {
        email: payload.email,
        password: payload.password,
        rememberMe: true,
      },
    });

    return true;
  } catch (error) {
    console.error("[registration] Automatic sign-in failed", {
      code: getAuthErrorCode(error),
      errorName: getErrorName(error),
    });

    return false;
  }
}

export async function registerAccountService(
  payload: RegistrationPayload,
): Promise<RegistrationResult> {
  try {
    if (payload.accountType === "doctor") {
      await ensureOperatorApplicationIndexes();
    }

    const authUserResult = await createAuthUser(payload);

    if (!authUserResult.success) {
      return authUserResult.result;
    }

    const userId = authUserResult.userId;

    try {
      if (payload.accountType === "doctor") {
        await finalizeOperatorRegistration(userId, payload);
      } else {
        await finalizePatientRegistration(userId, payload);
      }
    } catch (error) {
      console.error("[registration] Account finalization failed", {
        accountType: payload.accountType,
        errorName: getErrorName(error),
      });

      await cleanupCreatedUser(userId);

      return {
        success: false,
        fieldErrors: {},
        formError:
          payload.accountType === "doctor"
            ? OPERATOR_FINALIZE_ERROR
            : GENERIC_REGISTRATION_ERROR,
      };
    }

    const sessionCreated = await createRegistrationSession(payload);

    if (!sessionCreated) {
      await cleanupCreatedUser(userId);

      return {
        success: false,
        fieldErrors: {},
        formError: GENERIC_REGISTRATION_ERROR,
      };
    }

    return { success: true, accountType: payload.accountType };
  } catch (error) {
    console.error("[registration] Unexpected registration failure", {
      errorName: getErrorName(error),
    });

    return {
      success: false,
      fieldErrors: {},
      formError: GENERIC_REGISTRATION_ERROR,
    };
  }
}
