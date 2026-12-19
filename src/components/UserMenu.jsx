import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, LayoutDashboard, ListPlus, LogOut, MessageSquare, Package, Settings, ShieldCheck, Store, UserRound } from 'lucide-react'
import { Avatar, Dropdown } from '../pages/portal/dash/DashShell'
import { signOutHere } from '../lib/useHeaderUser'

/** Profile icon + menu in the website header; replaces "Login" for signed-in visitors. */
export default function UserMenu({ user }) {
  const navigate = useNavigate()
  const logout = async () => {
    await signOutHere()
    navigate('/login')
  }
  const links = [
    [user.isAdmin ? '/admin' : '/account', user.isAdmin ? 'Admin panel' : 'Dashboard', LayoutDashboard],
    ['/account?tab=profile', 'My profile', UserRound],
    ['/account?tab=security', 'Security', ShieldCheck],
    ['/account?tab=settings', 'Settings', Settings],
    ['/account?tab=purchases', 'My purchases', Package],
    ['/account?tab=messages', 'Messages', MessageSquare],
    ...(user.seller ? [['/account?tab=listings', 'My listings', ListPlus]] : []),
    ['/account?tab=seller', user.seller ? 'Seller profile' : 'Start selling', Store],
  ]
  return (
    <Dropdown
      className="nav-user"
      label="Account menu"
      button={<><Avatar name={user.name} url={user.seller?.avatar_url} size={38} /><ChevronDown size={15} aria-hidden="true" /></>}
    >
      <div className="nav-user-head"><strong>{user.name}</strong>{user.name !== user.email && <span>{user.email}</span>}</div>
      {links.map(([to, label, Icon]) => <Link key={to} to={to} rel="nofollow"><Icon size={16} aria-hidden="true" />{label}</Link>)}
      <button type="button" onClick={logout}><LogOut size={16} aria-hidden="true" />Sign out</button>
    </Dropdown>
  )
}
