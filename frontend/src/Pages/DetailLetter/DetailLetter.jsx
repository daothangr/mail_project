import { useParams, useNavigate, useLocation } from "react-router-dom";

export default function DetailLetter() {
  const { category, uid } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  if (!email) return <p>Không tìm thấy nội dung thư.</p>;

  return (
    <div style={{ padding: "1rem" }}>
      <button onClick={() => navigate(-1)}>⬅ Quay lại</button>

      <h2>{email.subject || "(Không có tiêu đề)"}</h2>

      <p><strong>From:</strong> {email.from || "Không rõ"}</p>
      <p><strong>To:</strong> {email.to || "Không rõ"}</p>
      <p><strong>Date:</strong> {email.date ? new Date(email.date).toLocaleString() : "Không rõ"}</p>

      {email.html ? (
        <div dangerouslySetInnerHTML={{ __html: email.html }} />
      ) : (
        <p>{email.text || ""}</p>
      )}

      {email.attachments?.length > 0 && (
        <div style={{ marginTop: "1rem" }}>
          <h4>📎 attachments:</h4>
          {email.attachments.map((att, i) => (
            <div key={i}>
              <a
                href={`http://localhost:3000${att.url}`}
                target="_blank"
                rel="noreferrer"
              >
                {att.filename}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
