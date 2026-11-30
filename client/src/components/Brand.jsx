import { Link } from 'react-router-dom';

/** The small wordmark used on the public page and in the dashboard. */
export default function Brand({ to = '/', light = false }) {
  return (
    <Link to={to} className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        TT
      </span>
      <span className="brand-name">TableTalk</span>
    </Link>
  );
}
