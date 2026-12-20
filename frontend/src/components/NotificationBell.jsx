import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { authedGet } from "../services/apiService.js";

export default function NotificationBell() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return undefined;
    let stop = false;
    const load = () => authedGet("/notifications").then((d) => { if (!stop) setUnread(d.unread); }).catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    return () => { stop = true; clearInterval(timer); };
  }, [user]);

  return (
    <Link to="/notifications" className="bell" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
      <Bell size={20} />
      {unread > 0 && <span className="badge">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
