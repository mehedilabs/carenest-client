const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDateValue(value: string): Date {
  return new Date(
    DATE_ONLY_PATTERN.test(value) ? `${value}T00:00:00.000Z` : value,
  );
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = parseDateValue(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = parseDateValue(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = parseDateValue(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function formatMoney(amount: number, currency: string): string {
  const code = (currency || "BDT").toUpperCase();
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);

  return `${code} ${formatted}`;
}

export function formatMode(mode: string | null | undefined): string {
  if (mode === "ONLINE") {
    return "Online consultation";
  }

  if (mode === "IN_PERSON") {
    return "In-person visit";
  }

  return mode?.trim() || "—";
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "CN";
  }

  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";
  return `${first}${last}`.toUpperCase() || "CN";
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return "0%";
  }

  return `${Math.round(value)}%`;
}

export function formatAttendance(status: string | null | undefined): string {
  switch (status) {
    case "PRESENT":
      return "Present";
    case "ABSENT":
      return "Absent";
    case "NOT_MARKED":
    default:
      return "Not marked";
  }
}
