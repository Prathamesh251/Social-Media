import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="py-4 mt-auto border-top" style={{ borderColor: "var(--app-border)" }}>
      <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2 px-4">
        <div className="d-flex align-items-center gap-2 small text-secondary">
          <img
            src="/qonvo-app-icon.svg"
            alt="Qonvo"
            width={20}
            height={20}
            className="rounded-2"
          />
          <span>
            © {new Date().getFullYear()} <strong className="text-body">Qonvo</strong>. Say more. Scroll less.
          </span>
        </div>
        <ul className="nav gap-3 small">
          <li className="nav-item">
            <Link to="/" className="text-decoration-none text-secondary">
              Feed
            </Link>
          </li>
          <li className="nav-item">
            <Link to="/create-post" className="text-decoration-none text-secondary">
              Create
            </Link>
          </li>
          <li className="nav-item">
            <Link to="/profile" className="text-decoration-none text-secondary">
              Profile
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
};

export default Footer;
