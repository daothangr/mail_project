
import React, { createContext, useState, useContext, useEffect, useRef } from "react";

const MailContext = createContext();
export const useMail = () => useContext(MailContext);

export const MailProvider = ({ children }) => {
    const [emails, setEmails] = useState([]); 
    const [newMailCount, setNewMailCount] = useState(0); // khi WS báo có thư mới
    const ws = useRef(null);
    const [category, setCategory] = useState(null);

  const token = localStorage.getItem("auth-token");

  // Kết nối WebSocket để nhận thông báo thư mới
  useEffect(() => {
    if (!token) return;

    ws.current = new WebSocket(`ws://localhost:4000?token=${token}`);

    ws.current.onopen = () => console.log("✅ WebSocket connected");

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      // console.log("📩 WS message:", data);

      if (data.type === "new_mail") {
        setNewMailCount((prev) => prev + 1); 
      }
    };

    ws.current.onclose = () => console.warn("⚠️ WebSocket disconnected");

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [token]);

  // Hàm fetch email (lọc theo category)
  const fetchEmailsByCategory = async (category) => {
    try {
      const res = await fetch(`http://localhost:3000/emails/${category}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      let data = await res.json();
      data.sort((a, b) => new Date(b.date) - new Date(a.date));

      // merge hoặc replace email theo category
      setEmails((prev) => {
        const others = prev.filter((e) => e.category !== category);
        return [...others, ...data];
      });

    } catch (err) {
      console.error(`❌ Lỗi lấy email ${category}:`, err);
    }
  };

  // Hàm get emails cho UI
  const getEmails = (category) => {
    return emails.filter((e) => e.category === category);
  };

  const value = {
    emails,
    setEmails,
    getEmails,
    fetchEmailsByCategory,
    newMailCount,
    category, 
    setCategory
  };

  return <MailContext.Provider value={value}>{children}</MailContext.Provider>;
};
