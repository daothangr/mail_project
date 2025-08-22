import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMail } from "../../Context/EmailContext";
import Toolbar from "../../Components/Toolbar/EmailToolbar";
import "./MailBox.css";

const MailBox = ({ category }) => {
  const navigate = useNavigate();
  const { getEmails, fetchEmailsByCategory, newMailCount, setCategory } = useMail();
  const emails = getEmails(category);
  const token = localStorage.getItem("auth-token");

  useEffect(() => {
    setCategory(category);
  })

  useEffect(() => {
      fetchEmailsByCategory(category);
  }, [category, newMailCount]);

  const getDisplayName = (raw) => {
    if (!raw) return "Không rõ";
    const match = raw.match(/^(.*?)\s*<(.+?)>$/);
    if (match) return match[1] || match[2].split("@")[0];
    return raw.split("@")[0];
  };

  const handleClickEmail = async (email) => {
    try {
      await fetch(`http://localhost:3000/emails/${category}/${email.uid}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      // Không cần setState thủ công vì email state chung nằm ở context
      navigate(`/mail/${category}/${email.uid}`, { state: { email } });
    } catch (err) {
      console.error("Lỗi khi đánh dấu đã đọc:", err);
    }
  };

  return (
    <div className="mailbox">
      <Toolbar />
      <div className="mailbox-wrapper">
        <table className="mail-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Subject</th>
              <th>Description</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {emails.length === 0 ? (
              <tr>
                <td colSpan="4" className="empty-msg">Không có thư</td>
              </tr>
            ) : (
              emails.map((email) => (
                <tr
                  key={email.uid}
                  className={!email.seen ? "unread" : ""}
                  onClick={() => handleClickEmail(email)}
                >
                  <td>
                    {category.toLowerCase() === "sent"
                      ? getDisplayName(email.to)
                      : getDisplayName(email.from)}
                  </td>
                  <td>{email.subject || "(Không có tiêu đề)"}</td>
                  <td>{email.text?.slice(0, 80) || ""}</td>
                  <td>{email.date ? new Date(email.date).toLocaleString() : ""}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MailBox;
