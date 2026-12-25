import { IsOptional, ValidateBy } from 'class-validator';

export class BriefQuery {
  @IsOptional()
  @ValidateBy(
    { name: 'isCalendarDate', validator: { validate: isCalendarDate } },
    { message: 'date must be a real date in YYYY-MM-DD format' },
  )
  date?: string;
}

function isCalendarDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  // Dates such as 2026-02-30 either fail to parse or roll over to another day.
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}
