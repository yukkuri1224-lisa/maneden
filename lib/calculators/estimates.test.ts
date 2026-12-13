import { residentBasicDeductionForIncome } from "@/lib/calculators/common/salary-income";
import { estimateDonation } from "@/lib/longtail/furusato-estimate";
import { decodeInputFromParams } from "@/lib/calculators/furusato-tax/schema";
import { INCOME_LEVELS } from "@/lib/longtail/levels";
import { spouseAllowance } from "@/lib/calculators/common/spouse";
import { test, expect } from "vitest";
import { calculateFreelanceTax } from "@/lib/calculators/freelance-tax";
import { calculateFurusato } from "@/lib/calculators/furusato-tax";
import { calculateSalaryTakeHome } from "@/lib/calculators/salary-take-home";
import { calculateHourlyWage } from "@/lib/calculators/hourly-wage";
import { calculateRetirementTax } from "@/lib/calculators/retirement-tax";
import { calculateBonusTakeHome } from "@/lib/calculators/bonus-take-home";
import { calculateIdeco } from "@/lib/calculators/ideco";
import { calculateNisa } from "@/lib/calculators/nisa";
import { calculateGiftTax } from "@/lib/calculators/gift-tax";
import { calculateInheritanceTax } from "@/lib/calculators/inheritance-tax";
import { findSubsidies } from "@/lib/calculators/subsidy-finder";
import { calculateSaasMetrics } from "@/lib/calculators/saas-metrics";
import { calculateRealEstate } from "@/lib/calculators/real-estate-yield";
import { calculateMortgage } from "@/lib/calculators/mortgage";
test("freelance-tax", () => {
  expect(
    calculateFreelanceTax({
      revenue: 3000000,
      expenses: 500000,
      blueReturnDeduction: 650000,
      dependents: 0,
      hasSpouse: false,
      spouseIncome: 0,
      invoiceStatus: "exempt",
      businessCategory: 5,
      isOver40: false,
    }).businessIncome,
  ).toBe(1850000);
});
test("furusato-tax", () => {
  expect(
    calculateFurusato({
      incomeType: "salary",
      income: 0,
      socialInsurance: 0,
      hasSpouse: false,
      dependents: 0,
    }).donationLimit,
  ).toBe(0);
});
test("salary-take-home", () => {
  expect(
    (() => {
      const s = calculateSalaryTakeHome({
        income: 5000000,
        isOver40: false,
        hasSpouse: false,
        dependents: 0,
      });
      return s.netIncome + s.incomeTax + s.residentTax + s.socialInsurance;
    })(),
  ).toBe(5000000);
});
test("hourly-wage", () => {
  expect(
    calculateHourlyWage({
      mode: "hourly-to-annual",
      hourlyWage: 1200,
      hoursPerDay: 8,
      daysPerWeek: 5,
      annualIncome: 0,
    }).annualIncome,
  ).toBe(2496000);
});
test("retirement-tax", () => {
  expect(
    calculateRetirementTax({
      amount: 8000000,
      yearsOfService: 20,
      isExecutive: false,
    }).totalTax,
  ).toBe(0);
});
test("bonus-take-home", () => {
  expect(
    calculateBonusTakeHome({
      bonus: 0,
      monthlySalary: 300000,
      isOver40: false,
      dependents: 0,
    }).netBonus,
  ).toBe(0);
});
test("ideco", () => {
  expect(
    calculateIdeco({
      category: "company-no-pension",
      income: 5000000,
      age: 35,
      monthlyContribution: 10000,
    }).annualContribution,
  ).toBe(120000);
});
test("nisa", () => {
  expect(
    calculateNisa({
      years: 10,
      monthlyContribution: 300000,
      initialLumpSum: 0,
      annualReturnPercent: 0,
    }).futureValue,
  ).toBe(18000000);
});
test("gift-tax", () => {
  expect(
    calculateGiftTax({ amount: 1100000, giftType: "general" }).taxAmount,
  ).toBe(0);
});
test("inheritance-tax", () => {
  expect(
    calculateInheritanceTax({ estate: 42000000, children: 2, hasSpouse: false })
      .totalTax,
  ).toBe(0);
});
test("subsidy-finder", () => {
  expect(
    findSubsidies({
      businessType: "corporation",
      investmentAmount: 1000000,
      employees: 1,
      purposes: [],
    }).length,
  ).toBe(0);
});
test("saas-metrics", () => {
  expect(
    calculateSaasMetrics({
      monthlyChurnRate: 2,
      arpu: 1000,
      grossMarginRate: 80,
      cac: 5000,
      customers: 100,
    }).arr,
  ).toBe(1200000);
});
test("real-estate-yield", () => {
  expect(
    calculateRealEstate({
      propertyPrice: 20000000,
      annualRent: 1000000,
      expenseRate: 20,
      buildingRatio: 50,
      structure: "wood",
      loanAmount: 0,
      loanYears: 20,
      interestRate: 1,
    }).grossYield,
  ).toBe(5);
});
test("mortgage", () => {
  expect(
    calculateMortgage({
      principal: 12000000,
      annualRatePercent: 0,
      years: 10,
      prepayment: 0,
      prepaymentAfterYears: 0,
    }).monthlyPayment,
  ).toBe(100000);
});
for (const [income, national, local] of [
  [9000000, 380000, 330000],
  [9000001, 260000, 220000],
  [9500000, 260000, 220000],
  [9500001, 130000, 110000],
  [10000000, 130000, 110000],
  [10000001, 0, 0],
]) {
  test(`spouse allowance at ${income}`, () => {
    expect(spouseAllowance(income, "income")).toBe(national);
    expect(spouseAllowance(income, "resident")).toBe(local);
  });
}
test("special allowance", () => {
  expect(spouseAllowance(5000000, "income", 950001)).toBe(360000);
  expect(spouseAllowance(5000000, "resident", 950001)).toBe(330000);
  expect(spouseAllowance(9200000, "resident", 1000001)).toBe(210000);
  expect(spouseAllowance(9600000, "income", 1330000)).toBe(10000);
  expect(spouseAllowance(5000000, "income", 1330001)).toBe(0);
});
test("salary above spouse allowance cutoff", () => {
  const input = { income: 12000000, isOver40: false, dependents: 0 };
  const net = (hasSpouse: boolean) =>
    calculateSalaryTakeHome({ ...input, hasSpouse }).netIncome;
  const limit = (hasSpouse: boolean) =>
    calculateFurusato({
      ...input,
      incomeType: "salary",
      socialInsurance: 1800000,
      hasSpouse,
    }).donationLimit;
  expect(net(true)).toBe(net(false));
  expect(limit(true)).toBe(limit(false));
});
test("prepayment only during the term", () => {
  const effect = (prepaymentAfterYears: number) =>
    calculateMortgage({
      principal: 12000000,
      annualRatePercent: 0,
      years: 10,
      prepayment: 1200000,
      prepaymentAfterYears,
    }).prepaymentEffect;
  expect(effect(10).applied).toBe(false);
  expect(effect(11).applied).toBe(false);
  expect(effect(2).monthsSaved).toBe(12);
});

test("income pages reproduce all four estimates in the calculator", () => {
  for (const { income } of INCOME_LEVELS) {
    for (const hasSpouse of [false, true]) {
      for (const dependents of [0, 1]) {
        const row = estimateDonation(income, hasSpouse, dependents);
        const params = new URL(row.href, "https://maneden.com").searchParams;
        const input = decodeInputFromParams(params);
        expect(input).toEqual({
          income,
          hasSpouse,
          dependents,
          incomeType: "salary",
          socialInsurance: row.socialInsurance,
        });
        expect(calculateFurusato(input).donationLimit).toBe(row.limit);
      }
    }
  }
});

for (const [total, deduction] of [
  [24_000_000, 430_000],
  [24_000_001, 290_000],
  [24_500_000, 290_000],
  [24_500_001, 150_000],
  [25_000_000, 150_000],
  [25_000_001, 0],
]) {
  test(`resident deduction at total income ${total}`, () => {
    expect(residentBasicDeductionForIncome(total)).toBe(deduction);
    const family = { hasSpouse: false, dependents: 0, isOver40: false };
    const salary = calculateSalaryTakeHome({
      ...family,
      income: total + 1_950_000,
    });
    const taxable = (social: number) =>
      Math.floor((total - deduction - social) / 1000) * 1000;
    expect(salary.taxableIncomeResident).toBe(taxable(salary.socialInsurance));
    const donation = calculateFurusato({
      ...family,
      income: total,
      incomeType: "business",
      socialInsurance: 0,
    });
    expect(donation.taxableIncomeResident).toBe(taxable(0));
    const business = calculateFreelanceTax({
      ...family,
      revenue: total,
      expenses: 0,
      blueReturnDeduction: 0,
      spouseIncome: 0,
      invoiceStatus: "exempt",
      businessCategory: 5,
    });
    const base = taxable(
      business.nationalHealthInsurance + business.nationalPension,
    );
    expect(business.residentTax).toBe(base / 10 + 5000);
  });
}
