import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="py-4 mt-auto border-top" style={{ borderColor: "var(--app-border)" }}>
      <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2 px-4">
        <span className="small text-secondary">
          © {new Date().getFullYear()} Pulse Social. Built with React &amp; Redux.
        </span>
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
