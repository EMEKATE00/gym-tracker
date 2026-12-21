import { Link } from 'react-router-dom';
import { formatEuros, type Totals } from '../../lib/money';
import { ChevronRightIcon } from '../icons';

/** "Dinero · 17,15 € gastado · +50,00 € entrado" for one day, linking to the money page. */
export default function MoneyDayRow({ money }: { money: Totals }) {
  return (
    <li>
      <Link to="/calendario/gastos" className="flex items-center gap-3 py-2.5 pr-1">
        <span aria-hidden="true" className="w-1 self-stretch rounded-full bg-neutral-500" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Dinero · {formatEuros(money.balance, true)}</span>
          <span className="label mt-0.5 flex flex-wrap gap-x-2 text-neutral-500">
            {money.expense > 0 && <span>{formatEuros(money.expense)} gastado</span>}
            {money.income > 0 && <span>{formatEuros(money.income)} ingresado</span>}
          </span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-neutral-600" />
      </Link>
    </li>
  );
}
