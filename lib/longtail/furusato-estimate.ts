import { calculateFurusato } from "@/lib/calculators/furusato-tax";
import { encodeInputToParams } from "@/lib/calculators/furusato-tax/schema";
import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";

export function estimateDonation(
  income: number,
  hasSpouse = false,
  dependents = 0,
) {
  const { socialInsurance } = calculateSalaryTakeHome({
    income,
    isOver40: false,
    hasSpouse,
    dependents,
  });
  const input = {
    incomeType: "salary" as const,
    income,
    socialInsurance,
    hasSpouse,
    dependents,
  };
  return {
    limit: calculateFurusato(input).donationLimit,
    socialInsurance,
    href: `/tools/furusato-tax?${encodeInputToParams(input)}`,
  };
}
