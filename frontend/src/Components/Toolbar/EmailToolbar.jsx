import React from 'react';
import './EmailToolbar.css';

const EmailToolbar = () => {
  return (
    <div className="email-toolbar">
    <div className="toolbar-middle">  
        <div className="toolbar-left">
          <button className="icon-button">
            <input type="checkbox" />
            <i className="fa-solid fa-caret-down"></i>
          </button>

          <button className="icon-button">
            <i className="fa-solid fa-rotate-right"></i>
          </button>

          <button className="icon-button">
            <i className="fa-solid fa-ellipsis-vertical"></i>
          </button>
        </div>

        {/* <div className="navbar-search">
          <i className="fas fa-search search-icon"></i>
          <input type="text" placeholder="Search" />
        </div> */}

        <div className="toolbar-right">
          <button className="icon-button">
            <i className="fa-solid fa-chevron-left"></i>
          </button>
          <button className="icon-button">
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailToolbar;
