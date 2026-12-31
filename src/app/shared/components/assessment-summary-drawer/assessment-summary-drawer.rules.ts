export interface AssessmentSummaryField {
  readonly label: string;
  readonly value: string;
}

export interface AssessmentSummarySection {
  readonly id: string;
  readonly title: string;
  readonly fields: readonly AssessmentSummaryField[];
}

export interface AssessmentSummaryInput {
  readonly context: 'individual' | 'corporate';
  readonly assessmentYear?: string;
  readonly returnScheme?: string;
  readonly incomeYearLabel?: string;
  readonly periodFrom?: string;
  readonly periodTo?: string;
  readonly residentStatus?: string;
  readonly countryOfResidence?: string;
  readonly location?: string;
  readonly taxpayerName?: string;
  readonly tin?: string;
  readonly assesseeStatus?: string;
  readonly companyType?: string;
  readonly businessType?: string;
  readonly hasTaxableIncome?: string;
  readonly incomeHeads?: readonly string[];
  readonly extraFlags?: readonly string[];
  readonly exemptIncome?: string;
  readonly rebateClaim?: string;
  readonly donationFlag?: string;
}

function cleanValue(value: string | null | undefined, fallback = 'Not set'): string {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function buildAssessmentSummarySections(
  input: AssessmentSummaryInput,
): readonly AssessmentSummarySection[] {
  const periodRange =
    input.periodFrom && input.periodTo
      ? `${input.periodFrom} to ${input.periodTo}`
      : cleanValue(input.periodFrom || input.periodTo);

  const overviewFields: AssessmentSummaryField[] = [
    { label: 'Return scheme', value: cleanValue(input.returnScheme) },
    { label: 'Assessment year', value: cleanValue(input.assessmentYear) },
    { label: 'Income year', value: cleanValue(input.incomeYearLabel) },
    { label: 'Income period', value: periodRange },
  ];

  const taxpayerFields: AssessmentSummaryField[] =
    input.context === 'individual'
      ? [
          { label: 'Taxpayer name', value: cleanValue(input.taxpayerName, 'Not entered') },
          { label: 'TIN (12 digits)', value: cleanValue(input.tin, 'Not entered') },
          { label: 'Resident status', value: cleanValue(input.residentStatus) },
          input.residentStatus === 'Non Resident'
            ? { label: 'Country of residence', value: cleanValue(input.countryOfResidence) }
            : { label: 'Location', value: cleanValue(input.location) },
        ]
      : [
          { label: 'Entity / Taxpayer', value: cleanValue(input.taxpayerName) },
          { label: 'Status of assessee', value: cleanValue(input.assesseeStatus) },
          ...(input.companyType ? [{ label: 'Company type', value: cleanValue(input.companyType) }] : []),
          { label: 'Business type', value: cleanValue(input.businessType) },
          { label: 'Location', value: cleanValue(input.location) },
        ];

  const headsValue =
    input.incomeHeads && input.incomeHeads.length > 0
      ? input.incomeHeads.join(', ')
      : input.hasTaxableIncome === 'No' || input.hasTaxableIncome === 'no'
        ? 'No taxable income declared'
        : 'None selected';

  const incomeFields: AssessmentSummaryField[] = [
    { label: 'Taxable income in income year', value: cleanValue(input.hasTaxableIncome) },
    { label: 'Selected heads of income', value: headsValue },
    ...(input.extraFlags && input.extraFlags.length > 0
      ? [{ label: 'Additional sources', value: input.extraFlags.join(', ') }]
      : []),
    { label: 'Tax-exempted income', value: cleanValue(input.exemptIncome, 'No') },
    ...(input.context === 'individual'
      ? [
          { label: 'Investment rebate claim', value: cleanValue(input.rebateClaim, 'No') },
          { label: '6th Schedule Part 2 donation', value: cleanValue(input.donationFlag, 'No') },
        ]
      : [{ label: 'CSR donation (6th Sch. Pt 2)', value: cleanValue(input.donationFlag, 'No') }]),
  ];

  return [
    { id: 'overview', title: 'Return & Period', fields: overviewFields },
    { id: 'taxpayer', title: input.context === 'individual' ? 'Taxpayer & Residency' : 'Entity & Classification', fields: taxpayerFields },
    { id: 'income', title: 'Heads of Income & Declarations', fields: incomeFields },
  ];
}
