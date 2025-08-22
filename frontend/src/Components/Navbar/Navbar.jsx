import React, { useState, useRef, useEffect } from "react";
import "./Navbar.css";
import SearchEmail from "../SearchEmail/SearchEmail";


const Navbar = () => {

    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    const toggleMenu = () => {
        setMenuOpen(!menuOpen);
    };

    const logout = async () => {
    const token = localStorage.getItem("auth-token");

    try {
        const res = await fetch("http://localhost:3000/logout", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        });

        if (res.ok) {
        console.log("✅ Logout thành công từ backend");
        } else {
        console.warn("⚠️ Logout backend trả lỗi:", res.status);
        }
    } catch (err) {
        console.error("❌ Lỗi khi gọi API logout:", err);
    }

    localStorage.removeItem("auth-token");
    window.location.replace("/login");
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
        if (menuRef.current && !menuRef.current.contains(e.target)) {
            setMenuOpen(false);
        }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

return (
    <div className="navbar">
      <div className="navbar-left">
        <i className="fa-solid fa-bars"></i>
        <span className="logo">Mailbox</span>
      </div>
      
      <SearchEmail />


    {/* Phải: avatar + icon */}
    <div className="navbar-right" ref={menuRef}>
        <img
        src="https://i.pravatar.cc/40"
        alt="avatar"
        className="avatar"
        onClick={toggleMenu}
        />
        <span className="icon"><i class="fa-solid fa-bell"></i></span> 
        {menuOpen && (
          <div className="dropdown-menu">
            <div className="dropdown-item">Profile</div>
            <hr />
            <div className="dropdown-item" onClick={logout}>
              Logout
            </div>
          </div>
        )}
    </div>
    </div>
);
};

export default Navbar;
