import React from 'react';
import './Sidebar.css';
import { NavLink } from 'react-router-dom';

const Sidebar = ({ onNewEmailClick }) => {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <button onClick={onNewEmailClick} className="compose-button">
          <i className="fa-solid fa-plus"></i> New Email
        </button>
      </div>

      <nav className="sidebar-nav">
        <ul>
          {/* <li>
            <NavLink
              to="/"
              end
              className={({ isActive }) => (isActive ? "selected" : "")}
            >
              <i className="fa-solid fa-house"></i> Home
            </NavLink>
          </li> */}
          <li>
            <NavLink
              to="/"
              className={({ isActive }) => (isActive ? "selected" : "")}
            >
              <i className="fa-solid fa-inbox"></i> Inbox
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/sent"
              className={({ isActive }) => (isActive ? "selected" : "")}
            >
              <i className="fa-solid fa-paper-plane"></i> Sent
            </NavLink>
          </li>
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
