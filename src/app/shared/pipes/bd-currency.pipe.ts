import { Pipe, PipeTransform } from '@angular/core';
import { formatBdCurrency } from '../../core/utils/financial-rules';

@Pipe({
  name: 'bdCurrency',
  standalone: true,
})
export class BdCurrencyPipe implements PipeTransform {
  transform(
    value: number | null | undefined,
    decimals = false,
    showZeroAsDash = false
  ): string {
    return formatBdCurrency(value, { decimals, showZeroAsDash });
  }
}
