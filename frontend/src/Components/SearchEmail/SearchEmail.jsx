import React, { useState } from "react";

import "./SearchEmail.css";

import { useMail } from "../../Context/EmailContext";

const SearchEmail = () => {
  const { category, setEmails } = useMail();

  const [filters, setFilters] = useState({
    subject: "",
    from: "",
    to: "",
    dateFrom: "",
    dateTo: "",
    text: "",
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  const token = localStorage.getItem("auth-token");

  const handleSimpleChange = (e) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      subject: value,
      text: value,
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const searchFilters = showAdvanced
      ? filters
      : {
          query: filters.subject || filters.text || "",
        };

    const filtersParam = encodeURIComponent(JSON.stringify(searchFilters));

    try {
      const res = await fetch(
        `http://localhost:3000/emails/${category}?filters=${filtersParam}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!res.ok) throw new Error("Lỗi server khi tìm kiếm");

      const data = await res.json();
      data.sort((a, b) => new Date(b.date) - new Date(a.date));
      setEmails(data);
      setShowAdvanced(false);
    } catch (err) {
      console.error("Lỗi tìm kiếm:", err);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="simple-search-form"
        aria-label="Form tìm kiếm đơn giản"
      >
        <div className="input-wrapper">
          <i className="fas fa-search search-icon" aria-hidden="true"></i>
          <input
            type="text"
            name="subject"
            placeholder={`Search in ${category}`}
            value={filters.subject}
            onChange={handleSimpleChange}
            aria-label="Tìm kiếm đơn giản"
          />
          <button
            type="button"
            className="btn-filter-inside"
            onClick={() => setShowAdvanced(true)}
            aria-label="Mở tìm kiếm nâng cao"
          >
            <i className="fas fa-filter" aria-hidden="true"></i>
          </button>
        </div>
      </form>

      {showAdvanced && (
        <div className="advanced-search-overlay" role="dialog" aria-modal="true">
          <div className="advanced-search-content">
            <h3>Advanced Search</h3>

            <form onSubmit={handleSubmit}>
              <div className="advanced-input-group">
                <input
                  type="text"
                  name="from"
                  placeholder="From"
                  value={filters.from}
                  onChange={handleChange}
                />
                <input
                  type="text"
                  name="to"
                  placeholder="To"
                  value={filters.to}
                  onChange={handleChange}
                />
                <input
                  type="text"
                  name="subject"
                  placeholder="Subject"
                  value={filters.subject}
                  onChange={handleChange}
                />
                <input
                  type="text"
                  name="text"
                  placeholder="Content"
                  value={filters.text}
                  onChange={handleChange}
                />
                <div className="date-field">
                  <label htmlFor="dateFrom">From Date:</label>
                  <input
                    id="dateFrom"
                    type="date"
                    name="dateFrom"
                    value={filters.dateFrom}
                    onChange={handleChange}
                  />
                </div>

                <div className="date-field">
                  <label htmlFor="dateTo">To Date:</label>
                  <input
                    id="dateTo"
                    type="date"
                    name="dateTo"
                    value={filters.dateTo}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="advanced-btn-group">
                <button type="submit" className="btn btn-submit">
                  Search
                </button>
                <button
                  type="button"
                  className="btn btn-close"
                  onClick={() => setShowAdvanced(false)}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default SearchEmail;
