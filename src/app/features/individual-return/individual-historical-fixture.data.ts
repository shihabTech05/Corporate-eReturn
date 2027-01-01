// Generated verbatim from src/app/features/individual-return/fixtures/individual-historical-data.json.
// Do not edit numbers manually; keep synchronized with the frozen synthetic fixture JSON.
export const RAW_INDIVIDUAL_HISTORICAL_FIXTURE = {
  "schemaVersion": "1.0",
  "purpose": "Three-year synthetic history for the existing individual prototype. Not a production import or a record of actual filings, tax, payments, official rates or refunds.",
  "currency": "BDT",
  "asOfDate": "2027-01-01",
  "targetDemoAccount": {
    "accountType": "individual",
    "match": "Existing explicitly designated individual demo sign-in identity only; do not seed real or newly registered accounts."
  },
  "seedPolicy": {
    "idempotencyKey": "individual-demo-historical-fixture-v1",
    "mode": "Merge missing immutable snapshots, never overwrite user data",
    "readOnlyHistoricalYears": true,
    "realPayment": false,
    "externalRequests": false,
    "officialStagingChanges": false,
    "noPriorYearRecalculation": true,
    "noCrossYearCreditCarry": true,
    "showSyntheticDataProvenanceInExistingDemoContext": true
  },
  "historicalReturns": [
    {
      "assessmentYear": "2023-2024",
      "incomePeriod": {
        "from": "2022-07-01",
        "to": "2023-06-30"
      },
      "returnId": "SIM-2023-RETURN",
      "filingType": "Regular",
      "submissionDate": "2023-11-22",
      "recordStatus": "Submitted (simulated historical snapshot)",
      "readOnly": true,
      "assessment": {
        "taxpayerType": "Individual",
        "residency": "Resident",
        "incomeHeads": [
          "Employment",
          "Financial assets",
          "Other sources"
        ],
        "source": "Synthetic demonstration profile"
      },
      "incomeSources": [
        {
          "sourceId": "EMP-A",
          "head": "Employment",
          "label": "Private employment",
          "grossIncome": 1100000,
          "exemptIncome": 200000,
          "taxableIncome": 900000,
          "nonCashBenefit": 0,
          "details": {
            "employerName": "Sample Services Ltd",
            "designation": "Officer",
            "employmentType": "Private/Other than Government Pay Scale",
            "basicSalary": 720000,
            "houseRentAllowance": 220000,
            "medicalAllowance": 60000,
            "conveyanceAllowance": 24000,
            "festivalBonus": 76000
          },
          "sourceTaxTransactionIds": [
            "SIM-2023-TDS-EMP"
          ],
          "sourceTaxDeducted": 36000
        },
        {
          "sourceId": "BANK-A",
          "head": "Financial assets",
          "label": "Bank deposit interest",
          "grossIncome": 50000,
          "exemptIncome": 0,
          "taxableIncome": 50000,
          "nonCashBenefit": 0,
          "details": {
            "bankName": "Sample Bank A",
            "accountType": "Savings",
            "branch": "Sample branch"
          },
          "sourceTaxTransactionIds": [
            "SIM-2023-TDS-BANK"
          ],
          "sourceTaxDeducted": 5000
        },
        {
          "sourceId": "SAV-A",
          "head": "Financial assets",
          "label": "Savings certificate profit",
          "grossIncome": 10000,
          "exemptIncome": 0,
          "taxableIncome": 10000,
          "nonCashBenefit": 0,
          "details": {
            "certificateType": "Sample certificate",
            "certificateRef": "SIM-2023-SAV-CERT"
          },
          "sourceTaxTransactionIds": [
            "SIM-2023-TDS-SAV"
          ],
          "sourceTaxDeducted": 1000
        },
        {
          "sourceId": "SVC-A",
          "head": "Other sources",
          "label": "Service / honorarium",
          "grossIncome": 40000,
          "exemptIncome": 0,
          "taxableIncome": 40000,
          "nonCashBenefit": 0,
          "details": {
            "payerName": "Sample Training Centre",
            "purpose": "Training honorarium"
          },
          "sourceTaxTransactionIds": [
            "SIM-2023-TDS-SVC"
          ],
          "sourceTaxDeducted": 4000
        }
      ],
      "incomeSummary": {
        "grossIncome": 1200000,
        "exemptIncome": 200000,
        "taxableIncome": 1000000,
        "cashSourceOfFund": 1200000,
        "netNonCashBenefits": 0
      },
      "taxSummary": {
        "grossAssessedTax": 95000,
        "investmentRebate": 10000,
        "otherLiabilities": 0,
        "surcharges": 0,
        "netTaxLiability": 85000,
        "sourceTaxCredit": 46000,
        "advanceTaxCredit": 25000,
        "priorRefundAdjustment": 0,
        "creditsBeforeSettlement": 71000,
        "netBeforeSettlement": 14000,
        "taxPaidWithReturn": 14000,
        "totalRecognizedCredits": 85000,
        "refundAtSubmission": 0,
        "refundDisbursed": 0,
        "outstandingAfterSettlement": 0,
        "calculationEvidence": "Frozen internally reconciled synthetic example; not certified prior-year statutory rates, slabs or exemptions."
      },
      "wealthSnapshot": {
        "previousNetWealth": 1800000,
        "assets": {
          "property": 1500000,
          "financialAssetsAndCash": 450000,
          "motorVehicle": 500000,
          "householdOther": 100000
        },
        "grossAssets": 2550000,
        "liabilities": {
          "sampleLoanBalance": 270000
        },
        "totalLiabilities": 270000,
        "netWealth": 2280000,
        "netWealthIncrease": 480000,
        "cashSourceOfFund": 1200000,
        "expenditure": {
          "livingAndOtherExpenses": 635000,
          "taxPaidAndWithheld": 85000,
          "total": 720000
        },
        "reconciliationDifference": 0
      },
      "ledgerTransactions": [
        {
          "transactionId": "SIM-2023-TDS-EMP",
          "assessmentYear": "2023-2024",
          "group": "Tax deducted at source",
          "category": "Employment — Section 86",
          "incomeSourceId": "EMP-A",
          "authority": "Sample Services Ltd",
          "documentType": "Certificate",
          "reference": "SIM-2023-TDS-EMP-DOC",
          "transactionDate": "2023-06-30",
          "availableAmount": 36000,
          "documentAmount": 36000,
          "claimedAmount": 36000,
          "includedAmount": 36000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "employer": "Sample Services Ltd"
          }
        },
        {
          "transactionId": "SIM-2023-TDS-BANK",
          "assessmentYear": "2023-2024",
          "group": "Tax deducted at source",
          "category": "Bank/FI interest",
          "incomeSourceId": "BANK-A",
          "authority": "Sample Bank A",
          "documentType": "Certificate",
          "reference": "SIM-2023-TDS-BANK-DOC",
          "transactionDate": "2023-06-30",
          "availableAmount": 5000,
          "documentAmount": 5000,
          "claimedAmount": 5000,
          "includedAmount": 5000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "branch": "Sample branch"
          }
        },
        {
          "transactionId": "SIM-2023-TDS-SAV",
          "assessmentYear": "2023-2024",
          "group": "Tax deducted at source",
          "category": "Savings certificate",
          "incomeSourceId": "SAV-A",
          "authority": "Sample Savings Office",
          "documentType": "Certificate",
          "reference": "SIM-2023-TDS-SAV-DOC",
          "transactionDate": "2023-04-15",
          "availableAmount": 1000,
          "documentAmount": 1000,
          "claimedAmount": 1000,
          "includedAmount": 1000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "certificateRef": "SIM-2023-SAV-CERT"
          }
        },
        {
          "transactionId": "SIM-2023-TDS-SVC",
          "assessmentYear": "2023-2024",
          "group": "Tax deducted at source",
          "category": "Other source tax — service",
          "incomeSourceId": "SVC-A",
          "authority": "Sample Training Centre",
          "documentType": "Certificate",
          "reference": "SIM-2023-TDS-SVC-DOC",
          "transactionDate": "2023-03-15",
          "availableAmount": 4000,
          "documentAmount": 4000,
          "claimedAmount": 4000,
          "includedAmount": 4000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "purpose": "Training honorarium"
          }
        },
        {
          "transactionId": "SIM-2023-AIT-CAR",
          "assessmentYear": "2023-2024",
          "group": "Advance income tax",
          "category": "AIT on car",
          "incomeSourceId": null,
          "authority": "Sample motor vehicle office",
          "documentType": "Challan",
          "reference": "SIM-2023-AIT-CAR-DOC",
          "transactionDate": "2023-02-15",
          "availableAmount": 25000,
          "documentAmount": 25000,
          "claimedAmount": 25000,
          "includedAmount": 25000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "registrationNo": "SIM-VEHICLE-A",
            "vehicleType": "Car",
            "paymentPurpose": "Motor vehicle advance tax"
          }
        },
        {
          "transactionId": "SIM-2023-RETURN-PAY",
          "assessmentYear": "2023-2024",
          "group": "Tax paid with return",
          "category": "Simulated payment with return",
          "incomeSourceId": null,
          "authority": "Sample payment service",
          "documentType": "Simulated challan",
          "reference": "SIM-2023-RETURN-PAY-DOC",
          "transactionDate": "2023-11-22",
          "availableAmount": 14000,
          "documentAmount": 14000,
          "claimedAmount": 14000,
          "includedAmount": 14000,
          "status": "Simulated successful settlement",
          "source": "local synthetic record",
          "details": {
            "method": "Internet Banking (simulated)",
            "paymentStatus": "success",
            "externalVerification": false
          }
        }
      ],
      "documents": [
        {
          "type": "Submitted return",
          "reference": "SIM-2023-RETURN",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Acknowledgement",
          "reference": "SIM-2023-ACK",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Tax certificate",
          "reference": "SIM-2023-TAX-CERT",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Simulated challan",
          "reference": "SIM-2023-RETURN-PAY-DOC",
          "simulated": true,
          "readOnly": true
        }
      ]
    },
    {
      "assessmentYear": "2024-2025",
      "incomePeriod": {
        "from": "2023-07-01",
        "to": "2024-06-30"
      },
      "returnId": "SIM-2024-RETURN",
      "filingType": "Regular",
      "submissionDate": "2024-11-20",
      "recordStatus": "Submitted (simulated historical snapshot)",
      "readOnly": true,
      "assessment": {
        "taxpayerType": "Individual",
        "residency": "Resident",
        "incomeHeads": [
          "Employment",
          "Financial assets",
          "Other sources",
          "Rent"
        ],
        "source": "Synthetic demonstration profile"
      },
      "incomeSources": [
        {
          "sourceId": "EMP-B",
          "head": "Employment",
          "label": "Government pay scale (local iBAS-style record)",
          "grossIncome": 1250000,
          "exemptIncome": 250000,
          "taxableIncome": 1000000,
          "nonCashBenefit": 0,
          "details": {
            "officeName": "Sample Public Office",
            "designation": "Officer",
            "employmentType": "Government Pay Scale (Payment through iBAS++)",
            "basicSalary": 800000,
            "houseRentAllowance": 280000,
            "medicalAllowance": 60000,
            "banglaNewYearAllowance": 20000,
            "festivalBonus": 90000,
            "ledgerAvailable": 45000,
            "externalVerification": false
          },
          "sourceTaxTransactionIds": [
            "SIM-2024-TDS-EMP"
          ],
          "sourceTaxDeducted": 45000
        },
        {
          "sourceId": "RENT-B",
          "head": "Rent",
          "label": "Net rental income",
          "grossIncome": 180000,
          "exemptIncome": 0,
          "taxableIncome": 180000,
          "nonCashBenefit": 0,
          "details": {
            "propertyType": "House property",
            "grossRent": 240000,
            "allowableExpenses": 60000,
            "netRentalIncome": 180000
          },
          "sourceTaxTransactionIds": [
            "SIM-2024-TDS-RENT"
          ],
          "sourceTaxDeducted": 9000
        },
        {
          "sourceId": "BANK-B",
          "head": "Financial assets",
          "label": "Bank deposit interest",
          "grossIncome": 55000,
          "exemptIncome": 0,
          "taxableIncome": 55000,
          "nonCashBenefit": 0,
          "details": {
            "bankName": "Sample Bank A",
            "accountType": "Savings"
          },
          "sourceTaxTransactionIds": [
            "SIM-2024-TDS-BANK"
          ],
          "sourceTaxDeducted": 5500
        },
        {
          "sourceId": "SAV-B",
          "head": "Financial assets",
          "label": "Savings certificate profit",
          "grossIncome": 20000,
          "exemptIncome": 0,
          "taxableIncome": 20000,
          "nonCashBenefit": 0,
          "details": {
            "certificateRef": "SIM-2024-SAV-CERT"
          },
          "sourceTaxTransactionIds": [
            "SIM-2024-TDS-SAV"
          ],
          "sourceTaxDeducted": 2000
        },
        {
          "sourceId": "DIV-B",
          "head": "Financial assets",
          "label": "Dividend",
          "grossIncome": 5000,
          "exemptIncome": 0,
          "taxableIncome": 5000,
          "nonCashBenefit": 0,
          "details": {
            "companyName": "Sample Company B"
          },
          "sourceTaxTransactionIds": [
            "SIM-2024-TDS-DIV"
          ],
          "sourceTaxDeducted": 500
        },
        {
          "sourceId": "SVC-B",
          "head": "Other sources",
          "label": "Service / honorarium",
          "grossIncome": 60000,
          "exemptIncome": 0,
          "taxableIncome": 60000,
          "nonCashBenefit": 0,
          "details": {
            "payerName": "Sample Training Centre",
            "purpose": "Training honorarium"
          },
          "sourceTaxTransactionIds": [
            "SIM-2024-TDS-SVC"
          ],
          "sourceTaxDeducted": 6000
        }
      ],
      "incomeSummary": {
        "grossIncome": 1570000,
        "exemptIncome": 250000,
        "taxableIncome": 1320000,
        "cashSourceOfFund": 1570000,
        "netNonCashBenefits": 0
      },
      "taxSummary": {
        "grossAssessedTax": 110000,
        "investmentRebate": 20000,
        "otherLiabilities": 0,
        "surcharges": 0,
        "netTaxLiability": 90000,
        "sourceTaxCredit": 68000,
        "advanceTaxCredit": 25000,
        "priorRefundAdjustment": 0,
        "creditsBeforeSettlement": 93000,
        "netBeforeSettlement": -3000,
        "taxPaidWithReturn": 0,
        "totalRecognizedCredits": 93000,
        "refundAtSubmission": 3000,
        "refundDisbursed": 0,
        "outstandingAfterSettlement": 0,
        "calculationEvidence": "Frozen internally reconciled synthetic example; not certified prior-year statutory rates, slabs or exemptions."
      },
      "wealthSnapshot": {
        "previousNetWealth": 2280000,
        "assets": {
          "property": 1700000,
          "financialAssetsAndCash": 700000,
          "motorVehicle": 650000,
          "householdOther": 130000
        },
        "grossAssets": 3180000,
        "liabilities": {
          "sampleLoanBalance": 280000
        },
        "totalLiabilities": 280000,
        "netWealth": 2900000,
        "netWealthIncrease": 620000,
        "cashSourceOfFund": 1570000,
        "expenditure": {
          "livingAndOtherExpenses": 857000,
          "taxPaidAndWithheld": 93000,
          "total": 950000
        },
        "reconciliationDifference": 0
      },
      "ledgerTransactions": [
        {
          "transactionId": "SIM-2024-TDS-EMP",
          "assessmentYear": "2024-2025",
          "group": "Tax deducted at source",
          "category": "Employment — Section 86 (local iBAS-style)",
          "incomeSourceId": "EMP-B",
          "authority": "Sample Public Office",
          "documentType": "Certificate",
          "reference": "SIM-2024-TDS-EMP-DOC",
          "transactionDate": "2024-06-30",
          "availableAmount": 45000,
          "documentAmount": 45000,
          "claimedAmount": 45000,
          "includedAmount": 45000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "officeName": "Sample Public Office",
            "designation": "Officer",
            "ledgerAvailable": 45000,
            "externalVerification": false
          }
        },
        {
          "transactionId": "SIM-2024-TDS-BANK",
          "assessmentYear": "2024-2025",
          "group": "Tax deducted at source",
          "category": "Bank/FI interest",
          "incomeSourceId": "BANK-B",
          "authority": "Sample Bank A",
          "documentType": "Certificate",
          "reference": "SIM-2024-TDS-BANK-DOC",
          "transactionDate": "2024-06-30",
          "availableAmount": 5500,
          "documentAmount": 5500,
          "claimedAmount": 5500,
          "includedAmount": 5500,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2024-TDS-SAV",
          "assessmentYear": "2024-2025",
          "group": "Tax deducted at source",
          "category": "Savings certificate",
          "incomeSourceId": "SAV-B",
          "authority": "Sample Savings Office",
          "documentType": "Certificate",
          "reference": "SIM-2024-TDS-SAV-DOC",
          "transactionDate": "2024-04-15",
          "availableAmount": 2000,
          "documentAmount": 2000,
          "claimedAmount": 2000,
          "includedAmount": 2000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "certificateRef": "SIM-2024-SAV-CERT"
          }
        },
        {
          "transactionId": "SIM-2024-TDS-DIV",
          "assessmentYear": "2024-2025",
          "group": "Tax deducted at source",
          "category": "Dividend",
          "incomeSourceId": "DIV-B",
          "authority": "Sample Company B",
          "documentType": "Certificate",
          "reference": "SIM-2024-TDS-DIV-DOC",
          "transactionDate": "2024-05-10",
          "availableAmount": 500,
          "documentAmount": 500,
          "claimedAmount": 500,
          "includedAmount": 500,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2024-TDS-SVC",
          "assessmentYear": "2024-2025",
          "group": "Tax deducted at source",
          "category": "Other source tax — service",
          "incomeSourceId": "SVC-B",
          "authority": "Sample Training Centre",
          "documentType": "Certificate",
          "reference": "SIM-2024-TDS-SVC-DOC",
          "transactionDate": "2024-03-15",
          "availableAmount": 6000,
          "documentAmount": 6000,
          "claimedAmount": 6000,
          "includedAmount": 6000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2024-TDS-RENT",
          "assessmentYear": "2024-2025",
          "group": "Tax deducted at source",
          "category": "Other source tax — rent",
          "incomeSourceId": "RENT-B",
          "authority": "Sample Tenant",
          "documentType": "Certificate",
          "reference": "SIM-2024-TDS-RENT-DOC",
          "transactionDate": "2024-06-25",
          "availableAmount": 9000,
          "documentAmount": 9000,
          "claimedAmount": 9000,
          "includedAmount": 9000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2024-AIT-CAR",
          "assessmentYear": "2024-2025",
          "group": "Advance income tax",
          "category": "AIT on car",
          "incomeSourceId": null,
          "authority": "Sample motor vehicle office",
          "documentType": "Challan",
          "reference": "SIM-2024-AIT-CAR-DOC",
          "transactionDate": "2024-02-15",
          "availableAmount": 25000,
          "documentAmount": 25000,
          "claimedAmount": 25000,
          "includedAmount": 25000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "registrationNo": "SIM-VEHICLE-A",
            "vehicleType": "Car"
          }
        },
        {
          "transactionId": "SIM-2024-REFUND",
          "assessmentYear": "2024-2025",
          "group": "Refund",
          "category": "Refund balance",
          "incomeSourceId": null,
          "authority": "Sample tax circle",
          "documentType": "Sample return refund balance",
          "reference": "SIM-2024-REFUND-DOC",
          "transactionDate": "2024-11-20",
          "availableAmount": 3000,
          "documentAmount": 3000,
          "claimedAmount": 0,
          "includedAmount": 0,
          "status": "Applied as adjustment in next sample assessment year",
          "source": "local synthetic record",
          "details": {
            "refundAmount": 3000,
            "refundDate": null,
            "disbursedAmount": 0,
            "adjustedInAssessmentYear": "2025-2026",
            "adjustmentTransactionId": "SIM-2025-REFUND-ADJ",
            "noActualRefund": true
          }
        }
      ],
      "documents": [
        {
          "type": "Submitted return",
          "reference": "SIM-2024-RETURN",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Acknowledgement",
          "reference": "SIM-2024-ACK",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Tax certificate",
          "reference": "SIM-2024-TAX-CERT",
          "simulated": true,
          "readOnly": true
        }
      ]
    },
    {
      "assessmentYear": "2025-2026",
      "incomePeriod": {
        "from": "2024-07-01",
        "to": "2025-06-30"
      },
      "returnId": "SIM-2025-RETURN",
      "filingType": "Regular",
      "submissionDate": "2025-11-23",
      "recordStatus": "Submitted (simulated historical snapshot)",
      "readOnly": true,
      "assessment": {
        "taxpayerType": "Individual",
        "residency": "Resident",
        "incomeHeads": [
          "Business / profession",
          "Capital gains",
          "Employment",
          "Financial assets",
          "Other sources",
          "Rent"
        ],
        "source": "Synthetic demonstration profile"
      },
      "incomeSources": [
        {
          "sourceId": "EMP-C1",
          "head": "Employment",
          "label": "Private employment — employer 1",
          "grossIncome": 900000,
          "exemptIncome": 170000,
          "taxableIncome": 730000,
          "nonCashBenefit": 0,
          "details": {
            "employerName": "Sample Services Ltd",
            "designation": "Senior Officer",
            "employmentType": "Private/Other than Government Pay Scale",
            "basicSalary": 600000,
            "houseRentAllowance": 170000,
            "medicalAllowance": 50000,
            "conveyanceAllowance": 20000,
            "festivalBonus": 60000
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-EMP1"
          ],
          "sourceTaxDeducted": 40000
        },
        {
          "sourceId": "EMP-C2",
          "head": "Employment",
          "label": "Private employment — employer 2",
          "grossIncome": 500000,
          "exemptIncome": 90000,
          "taxableIncome": 410000,
          "nonCashBenefit": 0,
          "details": {
            "employerName": "Sample Consulting Ltd",
            "designation": "Part-time Consultant",
            "employmentType": "Private/Other than Government Pay Scale",
            "basicSalary": 350000,
            "houseRentAllowance": 80000,
            "medicalAllowance": 30000,
            "festivalBonus": 40000
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-EMP2"
          ],
          "sourceTaxDeducted": 20000
        },
        {
          "sourceId": "RENT-C",
          "head": "Rent",
          "label": "Net rental income",
          "grossIncome": 200000,
          "exemptIncome": 0,
          "taxableIncome": 200000,
          "nonCashBenefit": 0,
          "details": {
            "propertyType": "House property",
            "grossRent": 270000,
            "allowableExpenses": 70000,
            "netRentalIncome": 200000
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-RENT"
          ],
          "sourceTaxDeducted": 10000
        },
        {
          "sourceId": "BANK-C",
          "head": "Financial assets",
          "label": "Bank deposit interest",
          "grossIncome": 70000,
          "exemptIncome": 0,
          "taxableIncome": 70000,
          "nonCashBenefit": 0,
          "details": {
            "bankName": "Sample Bank A",
            "accountType": "Savings"
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-BANK"
          ],
          "sourceTaxDeducted": 7000
        },
        {
          "sourceId": "SAV-C",
          "head": "Financial assets",
          "label": "Savings certificate profit",
          "grossIncome": 20000,
          "exemptIncome": 0,
          "taxableIncome": 20000,
          "nonCashBenefit": 0,
          "details": {
            "certificateRef": "SIM-2025-SAV-CERT"
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-SAV"
          ],
          "sourceTaxDeducted": 2000
        },
        {
          "sourceId": "DIV-C",
          "head": "Financial assets",
          "label": "Dividend",
          "grossIncome": 10000,
          "exemptIncome": 0,
          "taxableIncome": 10000,
          "nonCashBenefit": 0,
          "details": {
            "companyName": "Sample Company B"
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-DIV"
          ],
          "sourceTaxDeducted": 1000
        },
        {
          "sourceId": "SVC-C",
          "head": "Other sources",
          "label": "Service / honorarium",
          "grossIncome": 80000,
          "exemptIncome": 0,
          "taxableIncome": 80000,
          "nonCashBenefit": 0,
          "details": {
            "payerName": "Sample Training Centre",
            "purpose": "Training honorarium"
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-SVC"
          ],
          "sourceTaxDeducted": 8000
        },
        {
          "sourceId": "SIGN-C",
          "head": "Capital gains",
          "label": "Signing money (sample declared taxable amount)",
          "grossIncome": 60000,
          "exemptIncome": 0,
          "taxableIncome": 60000,
          "nonCashBenefit": 0,
          "details": {
            "purpose": "Signing money",
            "propertyDescription": "Sample property agreement"
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-SIGN"
          ],
          "sourceTaxDeducted": 6000
        },
        {
          "sourceId": "TRADE-C",
          "head": "Business / profession",
          "label": "Trading net income",
          "grossIncome": 70000,
          "exemptIncome": 0,
          "taxableIncome": 70000,
          "nonCashBenefit": 0,
          "details": {
            "businessName": "Sample Trade",
            "grossReceipts": 350000,
            "allowableExpenses": 280000
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-IMPORT"
          ],
          "sourceTaxDeducted": 3000
        },
        {
          "sourceId": "VEH-C",
          "head": "Business / profession",
          "label": "Commercial vehicle net income",
          "grossIncome": 30000,
          "exemptIncome": 0,
          "taxableIncome": 30000,
          "nonCashBenefit": 0,
          "details": {
            "businessName": "Sample transport business",
            "grossReceipts": 90000,
            "allowableExpenses": 60000
          },
          "sourceTaxTransactionIds": [
            "SIM-2025-TDS-VEH"
          ],
          "sourceTaxDeducted": 2000
        }
      ],
      "incomeSummary": {
        "grossIncome": 1940000,
        "exemptIncome": 260000,
        "taxableIncome": 1680000,
        "cashSourceOfFund": 1940000,
        "netNonCashBenefits": 0
      },
      "taxSummary": {
        "grossAssessedTax": 157000,
        "investmentRebate": 20000,
        "otherLiabilities": 0,
        "surcharges": 0,
        "netTaxLiability": 137000,
        "sourceTaxCredit": 99000,
        "advanceTaxCredit": 35000,
        "priorRefundAdjustment": 3000,
        "creditsBeforeSettlement": 137000,
        "netBeforeSettlement": 0,
        "taxPaidWithReturn": 0,
        "totalRecognizedCredits": 137000,
        "refundAtSubmission": 0,
        "refundDisbursed": 0,
        "outstandingAfterSettlement": 0,
        "calculationEvidence": "Frozen internally reconciled synthetic example; not certified prior-year statutory rates, slabs or exemptions."
      },
      "wealthSnapshot": {
        "previousNetWealth": 2900000,
        "assets": {
          "property": 1900000,
          "financialAssetsAndCash": 1000000,
          "motorVehicle": 800000,
          "householdOther": 150000
        },
        "grossAssets": 3850000,
        "liabilities": {
          "sampleLoanBalance": 250000
        },
        "totalLiabilities": 250000,
        "netWealth": 3600000,
        "netWealthIncrease": 700000,
        "cashSourceOfFund": 1940000,
        "expenditure": {
          "livingAndOtherExpenses": 1106000,
          "taxPaidAndWithheld": 134000,
          "total": 1240000
        },
        "reconciliationDifference": 0
      },
      "ledgerTransactions": [
        {
          "transactionId": "SIM-2025-TDS-EMP1",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Employment — Section 86",
          "incomeSourceId": "EMP-C1",
          "authority": "Sample Services Ltd",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-EMP1-DOC",
          "transactionDate": "2025-06-30",
          "availableAmount": 40000,
          "documentAmount": 40000,
          "claimedAmount": 40000,
          "includedAmount": 40000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-EMP2",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Employment — Section 86",
          "incomeSourceId": "EMP-C2",
          "authority": "Sample Consulting Ltd",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-EMP2-DOC",
          "transactionDate": "2025-06-30",
          "availableAmount": 20000,
          "documentAmount": 20000,
          "claimedAmount": 20000,
          "includedAmount": 20000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-BANK",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Bank/FI interest",
          "incomeSourceId": "BANK-C",
          "authority": "Sample Bank A",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-BANK-DOC",
          "transactionDate": "2025-06-30",
          "availableAmount": 7000,
          "documentAmount": 7000,
          "claimedAmount": 7000,
          "includedAmount": 7000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-SAV",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Savings certificate",
          "incomeSourceId": "SAV-C",
          "authority": "Sample Savings Office",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-SAV-DOC",
          "transactionDate": "2025-04-15",
          "availableAmount": 2000,
          "documentAmount": 2000,
          "claimedAmount": 2000,
          "includedAmount": 2000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "certificateRef": "SIM-2025-SAV-CERT"
          }
        },
        {
          "transactionId": "SIM-2025-TDS-DIV",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Dividend",
          "incomeSourceId": "DIV-C",
          "authority": "Sample Company B",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-DIV-DOC",
          "transactionDate": "2025-05-10",
          "availableAmount": 1000,
          "documentAmount": 1000,
          "claimedAmount": 1000,
          "includedAmount": 1000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-SVC",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Other source tax — service",
          "incomeSourceId": "SVC-C",
          "authority": "Sample Training Centre",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-SVC-DOC",
          "transactionDate": "2025-03-15",
          "availableAmount": 8000,
          "documentAmount": 8000,
          "claimedAmount": 8000,
          "includedAmount": 8000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-RENT",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Other source tax — rent",
          "incomeSourceId": "RENT-C",
          "authority": "Sample Tenant",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-RENT-DOC",
          "transactionDate": "2025-06-25",
          "availableAmount": 10000,
          "documentAmount": 10000,
          "claimedAmount": 10000,
          "includedAmount": 10000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-SIGN",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Other source tax — signing money",
          "incomeSourceId": "SIGN-C",
          "authority": "Sample Agreement Counterparty",
          "documentType": "Certificate",
          "reference": "SIM-2025-TDS-SIGN-DOC",
          "transactionDate": "2025-01-15",
          "availableAmount": 6000,
          "documentAmount": 6000,
          "claimedAmount": 6000,
          "includedAmount": 6000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {}
        },
        {
          "transactionId": "SIM-2025-TDS-IMPORT",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Import source tax",
          "incomeSourceId": "TRADE-C",
          "authority": "Sample Customs Office",
          "documentType": "Challan",
          "reference": "SIM-2025-TDS-IMPORT-DOC",
          "transactionDate": "2025-02-10",
          "availableAmount": 3000,
          "documentAmount": 3000,
          "claimedAmount": 3000,
          "includedAmount": 3000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "billOfEntry": "SIM-2025-BOE-01"
          }
        },
        {
          "transactionId": "SIM-2025-TDS-VEH",
          "assessmentYear": "2025-2026",
          "group": "Tax deducted at source",
          "category": "Commercial vehicle source tax",
          "incomeSourceId": "VEH-C",
          "authority": "Sample motor vehicle office",
          "documentType": "Challan",
          "reference": "SIM-2025-TDS-VEH-DOC",
          "transactionDate": "2025-02-15",
          "availableAmount": 2000,
          "documentAmount": 2000,
          "claimedAmount": 2000,
          "includedAmount": 2000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "registrationNo": "SIM-COMMERCIAL-VEHICLE"
          }
        },
        {
          "transactionId": "SIM-2025-AIT-CAR",
          "assessmentYear": "2025-2026",
          "group": "Advance income tax",
          "category": "AIT on car",
          "incomeSourceId": null,
          "authority": "Sample motor vehicle office",
          "documentType": "Challan",
          "reference": "SIM-2025-AIT-CAR-DOC",
          "transactionDate": "2025-02-15",
          "availableAmount": 25000,
          "documentAmount": 25000,
          "claimedAmount": 25000,
          "includedAmount": 25000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "registrationNo": "SIM-VEHICLE-A",
            "vehicleType": "Car"
          }
        },
        {
          "transactionId": "SIM-2025-AIT-154",
          "assessmentYear": "2025-2026",
          "group": "Advance income tax",
          "category": "AIT — section 154",
          "incomeSourceId": null,
          "authority": "Sample tax circle",
          "documentType": "Challan",
          "reference": "SIM-2025-AIT-154-DOC",
          "transactionDate": "2025-03-01",
          "availableAmount": 5000,
          "documentAmount": 5000,
          "claimedAmount": 5000,
          "includedAmount": 5000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "section": "154"
          }
        },
        {
          "transactionId": "SIM-2025-AIT-IMPORT",
          "assessmentYear": "2025-2026",
          "group": "Advance income tax",
          "category": "AIT on import",
          "incomeSourceId": "TRADE-C",
          "authority": "Sample Customs Office",
          "documentType": "Challan",
          "reference": "SIM-2025-AIT-IMPORT-DOC",
          "transactionDate": "2025-02-10",
          "availableAmount": 5000,
          "documentAmount": 5000,
          "claimedAmount": 5000,
          "includedAmount": 5000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "billOfEntry": "SIM-2025-BOE-01",
            "distinctFromSourceTax": true
          }
        },
        {
          "transactionId": "SIM-2025-REFUND-ADJ",
          "assessmentYear": "2025-2026",
          "group": "Adjustment",
          "category": "Previous-year refund adjustment",
          "incomeSourceId": null,
          "authority": "Sample tax circle",
          "documentType": "Sample refund adjustment record",
          "reference": "SIM-2025-REFUND-ADJ-DOC",
          "transactionDate": "2025-11-23",
          "availableAmount": 3000,
          "documentAmount": 3000,
          "claimedAmount": 3000,
          "includedAmount": 3000,
          "status": "Included in submitted sample",
          "source": "local synthetic record",
          "details": {
            "originAssessmentYear": "2024-2025",
            "originRefundTransactionId": "SIM-2024-REFUND",
            "adjustmentDate": "2025-11-23",
            "externalVerification": false
          }
        }
      ],
      "documents": [
        {
          "type": "Submitted return",
          "reference": "SIM-2025-RETURN",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Acknowledgement",
          "reference": "SIM-2025-ACK",
          "simulated": true,
          "readOnly": true
        },
        {
          "type": "Tax certificate",
          "reference": "SIM-2025-TAX-CERT",
          "simulated": true,
          "readOnly": true
        }
      ]
    }
  ],
  "newAssessmentYear": {
    "assessmentYear": "2026-2027",
    "incomePeriod": {
      "from": "2025-07-01",
      "to": "2026-06-30"
    },
    "filingStatus": "Not started",
    "currentDraft": null,
    "incomeSources": [],
    "ledgerTransactions": [],
    "sourceTaxCredit": 0,
    "advanceTaxCredit": 0,
    "priorRefundAdjustment": 0,
    "taxPaidWithReturn": 0,
    "previousNetWealthAvailableForExplicitAutofill": 3600000,
    "previousNetWealthAutofillSource": "SIM-2025-RETURN",
    "autofillRequiresUserConfirmation": true
  },
  "emptyCategoryStates": [
    "Environmental surcharge",
    "Unadjusted carry-forward",
    "Section 173 (no sample claim)",
    "Failed or cancelled payment attempts (none in the three frozen records)"
  ],
  "validation": {
    "years": 3,
    "transactionRows": 28,
    "includedTransactionRows": 27,
    "incomeSourceRows": 20,
    "uniqueTransactionIdsAndReferences": true,
    "incomeTotalsReconciled": true,
    "taxAndLedgerTotalsReconciled": true,
    "wealthContinuityReconciled": true,
    "priorRefundAdjustmentLinkedExactlyOnce": true,
    "currentYearEmpty": true
  }
} as const;
