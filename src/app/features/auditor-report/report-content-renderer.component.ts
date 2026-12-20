import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import {
  AuditorReportFormatting,
  AuditorReportSections,
  ReportFormattedBlock,
} from './auditor-report.models';
import { DEFAULT_REPORT_FORMATTING } from './auditor-report.mock-data';
import { parseFormattedBlocks } from './auditor-report.rules';

@Component({
  selector: 'er-report-content-renderer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="er-report-prose"
      [style.font-size]="formatting.fontSize"
      [style.text-align]="formatting.textAlign"
      [style.color]="formatting.textColor"
      [style.background-color]="
        formatting.highlightColor !== 'transparent' ? formatting.highlightColor : null
      "
    >
      @if (sections.opinionIntro.trim() || sections.opinionConclusion.trim()) {
        <section class="er-prose-section">
          @if (showOpinionHeading) {
            <h3 class="er-prose-heading">Opinion</h3>
          }
          @if (sections.opinionIntro.trim()) {
            <ng-container
              *ngTemplateOutlet="blockList; context: { blocks: parseBlocks(sections.opinionIntro) }"
            />
          }
          @if (sections.opinionConclusion.trim()) {
            <ng-container
              *ngTemplateOutlet="
                blockList;
                context: { blocks: parseBlocks(sections.opinionConclusion) }
              "
            />
          }
        </section>
      }

      @if (sections.basisForOpinion.trim()) {
        <section class="er-prose-section">
          <h3 class="er-prose-heading">Basis for Opinion</h3>
          <ng-container
            *ngTemplateOutlet="blockList; context: { blocks: parseBlocks(sections.basisForOpinion) }"
          />
        </section>
      }

      @if (sections.keyAuditMatters.trim()) {
        <section class="er-prose-section">
          <h3 class="er-prose-heading">Key Audit Matters</h3>
          <ng-container
            *ngTemplateOutlet="blockList; context: { blocks: parseBlocks(sections.keyAuditMatters) }"
          />
        </section>
      }

      @if (sections.otherLegalAndRegulatory.trim()) {
        <section class="er-prose-section">
          <ng-container
            *ngTemplateOutlet="
              blockList;
              context: { blocks: parseBlocks(sections.otherLegalAndRegulatory) }
            "
          />
        </section>
      }
    </div>

    <ng-template #blockList let-blocks="blocks">
      @for (block of blocks; track $index) {
        @switch (block.type) {
          @case ('heading') {
            @if (block.level === 2) {
              <h3 class="er-prose-h2">{{ block.text }}</h3>
            } @else {
              <h4 class="er-prose-h3">{{ block.text }}</h4>
            }
          }
          @case ('paragraph') {
            <p class="er-prose-paragraph">
              @for (seg of block.segments; track $index) {
                @if (seg.bold) {
                  <strong>{{ seg.text }}</strong>
                } @else if (seg.italic) {
                  <em>{{ seg.text }}</em>
                } @else if (seg.underline) {
                  <u>{{ seg.text }}</u>
                } @else if (seg.strikethrough) {
                  <s>{{ seg.text }}</s>
                } @else if (seg.subscript) {
                  <sub>{{ seg.text }}</sub>
                } @else if (seg.superscript) {
                  <sup>{{ seg.text }}</sup>
                } @else {
                  <span>{{ seg.text }}</span>
                }
              }
            </p>
          }
          @case ('bullet-list') {
            <ul class="er-prose-list">
              @for (item of block.items; track $index) {
                <li>
                  @for (seg of item; track $index) {
                    @if (seg.bold) {
                      <strong>{{ seg.text }}</strong>
                    } @else if (seg.italic) {
                      <em>{{ seg.text }}</em>
                    } @else if (seg.underline) {
                      <u>{{ seg.text }}</u>
                    } @else if (seg.strikethrough) {
                      <s>{{ seg.text }}</s>
                    } @else if (seg.subscript) {
                      <sub>{{ seg.text }}</sub>
                    } @else if (seg.superscript) {
                      <sup>{{ seg.text }}</sup>
                    } @else {
                      <span>{{ seg.text }}</span>
                    }
                  }
                </li>
              }
            </ul>
          }
          @case ('numbered-list') {
            <ol class="er-prose-list">
              @for (item of block.items; track $index) {
                <li>
                  @for (seg of item; track $index) {
                    @if (seg.bold) {
                      <strong>{{ seg.text }}</strong>
                    } @else if (seg.italic) {
                      <em>{{ seg.text }}</em>
                    } @else if (seg.underline) {
                      <u>{{ seg.text }}</u>
                    } @else if (seg.strikethrough) {
                      <s>{{ seg.text }}</s>
                    } @else if (seg.subscript) {
                      <sub>{{ seg.text }}</sub>
                    } @else if (seg.superscript) {
                      <sup>{{ seg.text }}</sup>
                    } @else {
                      <span>{{ seg.text }}</span>
                    }
                  }
                </li>
              }
            </ol>
          }
          @case ('table') {
            <div class="table-responsive mb-3">
              <table class="table table-bordered table-sm er-prose-table mb-0">
                <tbody>
                  @for (row of block.rows; track $index; let rowIdx = $index) {
                    <tr>
                      @for (cell of row; track $index) {
                        @if (rowIdx === 0) {
                          <th scope="col">{{ cell }}</th>
                        } @else {
                          <td>{{ cell }}</td>
                        }
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      }
    </ng-template>
  `,
  styles: [
    `
      .er-report-prose {
        line-height: 1.72;
        overflow-wrap: anywhere;
        border-radius: var(--er-radius-xs);
      }

      .er-prose-section {
        margin-bottom: 1.25rem;
      }

      .er-prose-section:last-child {
        margin-bottom: 0;
      }

      .er-prose-heading {
        font-size: 1em;
        font-weight: 600;
        color: var(--er-ink);
        margin: 0 0 0.45rem;
      }

      .er-prose-h2 {
        font-size: 1.15em;
        font-weight: 700;
        color: var(--er-ink);
        margin: 1rem 0 0.45rem;
      }

      .er-prose-h3 {
        font-size: 1.02em;
        font-weight: 600;
        color: var(--er-ink);
        margin: 0.9rem 0 0.4rem;
      }

      .er-prose-paragraph {
        margin: 0 0 0.85rem;
        white-space: pre-line;
      }

      .er-prose-paragraph:last-child {
        margin-bottom: 0;
      }

      .er-prose-list {
        padding-left: 1.35rem;
        margin: 0 0 0.85rem;
      }

      .er-prose-list li {
        margin-bottom: 0.3rem;
      }

      .er-prose-table th {
        background-color: var(--er-bg-subtle);
        font-weight: 600;
      }
    `,
  ],
})
export class ReportContentRendererComponent {
  @Input({ required: true }) sections!: AuditorReportSections;
  @Input() formatting: AuditorReportFormatting = DEFAULT_REPORT_FORMATTING;
  @Input() showOpinionHeading = true;

  parseBlocks(raw: string): readonly ReportFormattedBlock[] {
    return parseFormattedBlocks(raw);
  }
}
