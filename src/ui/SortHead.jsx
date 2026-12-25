import { IconSort } from './icons.jsx';

/** A column title that sorts: { by, desc } is what the table is sorted by now. */
export function SortHead({ id, label, sort, onSort, className }) {
  const on = sort.by === id;
  return (
    <th scope="col" className={className} aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : undefined}>
      <button type="button" className={`dash-sort${on ? ' is-on' : ''}`} onClick={() => onSort({ by: id, desc: on ? !sort.desc : true })}>
        {label}
        <span className="dash-sort-icon">{on && <IconSort desc={sort.desc} />}</span>
      </button>
    </th>
  );
}
