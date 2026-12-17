"use server";

import {
  validateRegistrationInput,
  type RegistrationResult,
} from "@/lib/registration-rules";
import { registerAccountService } from "@/lib/registration-service";

export async function registerAccount(input: unknown): Promise<RegistrationResult> {
  const validation = validateRegistrationInput(input);

  if (!validation.success) {
    return {
      success: false,
      fieldErrors: validation.fieldErrors,
    };
  }

  return registerAccountService(validation.data);
}
