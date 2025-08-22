import React, { useState } from 'react';
import './CreateNewLetter.css';

const CreateNewLetter = ({ onClose }) => {
  const API_URL = "http://localhost:3000"; 

  const [form, setForm] = useState({
    to: '',
    subject: '',
    body: '',
  });

  const [attachments, setAttachments] = useState([]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleFileChange = (e) => {
    setAttachments(e.target.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("auth-token");

    const formData = new FormData();
    formData.append("to", form.to);
    formData.append("subject", form.subject);
    formData.append("body", form.body);    

    for (let i = 0; i < attachments.length; i++) {
      formData.append("attachments", attachments[i]);
    }

    try {
      const response = await fetch(`${API_URL}/send-email`, {
        method: 'POST',
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        body: formData,
      });
      console.log(formData);
      const result = await response.json();

      if (response.ok) {
        alert('Email sent successfully!');
        onClose(); 
      } else {
        alert('Error sending email: ' + result.error);
      }
    } catch (error) {
      console.log('Network error: ' + error.message);
    }
  };  

  return (
    <div className="new-email-overlay">
      <div className="new-email-box">
        <h2>Compose mail</h2>
        <form onSubmit={handleSubmit} className="new-email-form">
          <input
            type="email"
            name="to"
            placeholder="To"
            value={form.to}
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="subject"
            placeholder="Subject"
            value={form.subject}
            onChange={handleChange}
            required
          />
          <textarea
            name="body"
            placeholder="Content..."
            value={form.body}
            onChange={handleChange}
            required
          />
          <input
            type="file"
            multiple
            onChange={handleFileChange}
          />
          
          <div className="actions">
            <button type="button" className="close-btn" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="send-btn">
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateNewLetter;
