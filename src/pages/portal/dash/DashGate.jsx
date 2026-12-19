import { Link } from 'react-router-dom'
import logo from '../../../assets/AE-Seller-Logo.webp'
import { Loading, NeedLogin } from '../ui'

/** Shown instead of a dashboard while the login is checked, when signed out, or without admin rights. */
export default function DashGate({ loading, title, next, denied }) {
  return (
    <section className="ds-gate">
      <Link to="/" className="ds-logo"><img src={logo} alt="AE Seller - Advanced Enterprise Seller" width="408" height="100" /></Link>
      <h1>{title}</h1>
      {loading ? (
        <Loading />
      ) : denied ? (
        <div className="pt-card pt-center">
          <h2>No admin access</h2>
          <p className="pt-muted">You're signed in as {denied}, which is not an admin account.</p>
          <Link className="btn" to="/account">Go to my account</Link>
        </div>
      ) : (
        <NeedLogin next={next} />
      )}
    </section>
  )
}
