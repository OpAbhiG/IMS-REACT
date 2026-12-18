import { apiFetch } from '../api';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

export default function ViewItems() {
  const [searchParams] = useSearchParams();

  const selectedCategory = searchParams.get("item");
  const [items, setItems] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editMode, setEditMode] = useState(false);
  const [editFile, setEditFile] = useState(null);
  const [relocateMode, setRelocateMode] = useState(false);
  const [historyMode, setHistoryMode] = useState(false);

  const [form, setForm] = useState({});
  const [relocateForm, setRelocateForm] = useState({
    from: '',
    to: '',
    assignedTo: '',
    reason: '',
    by: ''
  });

  // Search & Sort
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState('name-asc');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/assets')
      .then(res => res.json())
      .then(data => {
        const grouped = {};

        data.forEach(item => {
          const category = item.itemName || "Others";

          if (!grouped[category]) {
            grouped[category] = [];
          }

          grouped[category].push({
            id: item.id,
            name: item.itemName,
            model: item.model,
            serialNumber: item.serialNumber,
            user: item.username,
            vendor: item.vendor,
            price: item.price,
            invoice: item.invoice_no,
            buyDate: item.buyDate,
            registeredDate: item.registered_on,
            extraDetails: item.extraDetails,
            file: item.file,
            location: item.location,
            updatedDate: item.updatedAt,
            relocateHistory: item.relocateHistory || []
          });
        });

        setItems(grouped);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  // Go back to page 1 whenever the search, sort, category or page size changes
  useEffect(() => {
    setPage(1);
  }, [searchTerm, sortOption, selectedCategory, pageSize]);

  const allItems = [];
  Object.keys(items).forEach(cat => {
    items[cat].forEach((item, idx) => {
      allItems.push({ ...item, category: cat, index: idx });
    });
  });

  // Filter by search
  let filteredItems = allItems.filter(item => {
    if (selectedCategory && item.name !== selectedCategory) {
      return false;
    }

    const term = searchTerm.toLowerCase();

    return (
      (item.name || '').toLowerCase().includes(term) ||
      (item.model || '').toLowerCase().includes(term) ||
      (item.serialNumber || '').toLowerCase().includes(term) ||
      (item.user || '').toLowerCase().includes(term) ||
      (item.vendor || '').toLowerCase().includes(term)
    );
  });

  // Sort based on dropdown selection
  filteredItems.sort((a, b) => {
    switch (sortOption) {
      case 'name-asc':
        return (a.name || '').localeCompare(b.name || '');
      case 'name-desc':
        return (b.name || '').localeCompare(a.name || '');
      case 'price-high':
        return (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0);
      case 'price-low':
        return (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0);
      default:
        return 0;
    }
  });

  // Pagination calculations
  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pagedItems = filteredItems.slice(startIndex, startIndex + pageSize);

  // Shows up to 5 page numbers around the current page
  const getPageNumbers = () => {
    const pages = [];
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  };

  // DELETE
  const handleDelete = async (item) => {
    if (!window.confirm("Delete item?")) return;

    try {
      await apiFetch(`/api/assets/${item.id}`, {
        method: "DELETE"
      });

      window.location.reload();
    } catch (err) {
      console.error("Delete Error:", err);
    }
  };

  // EDIT
  const openEdit = (item) => {
    setSelectedItem(item);
    setForm(item);
    setEditFile(null);
    setEditMode(true);
  };

  const handleEditSave = async () => {
    try {
      const formData = new FormData();
      const add = (key, value) => formData.append(key, value ?? '');

      add('itemName', form.name);
      add('model', form.model);
      add('serialNumber', form.serialNumber);
      add('username', form.user);
      add('vendor', form.vendor);
      add('price', form.price);
      add('invoice_no', form.invoice);
      add('buyDate', form.buyDate);
      add('registered_on', form.registeredDate);
      add('extraDetails', form.extraDetails);
      if (editFile) formData.append('file', editFile);

      const res = await apiFetch(`/api/assets/${selectedItem.id}`, {
        method: "PUT",
        body: formData
      });

      if (!res.ok) {
        alert("Update failed");
        return;
      }

      setEditMode(false);
      setEditFile(null);
      window.location.reload();

    } catch (err) {
      console.error("Update Error:", err);
    }
  };

  // RELOCATE
  const handleRelocate = async () => {
    try {
      await apiFetch(`/api/assets/${selectedItem.id}/relocate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fromLocation: relocateForm.from,
          toLocation: relocateForm.to,
          assignedTo: relocateForm.assignedTo,
          reason: relocateForm.reason,
          relocatedBy: relocateForm.by
        })
      });

      setRelocateMode(false);
      window.location.reload();

    } catch (err) {
      console.error("Relocate Error:", err);
    }
  };

  const openRelocate = (item) => {
    setSelectedItem(item);
    setRelocateForm({
      from: item.location || '',
      to: '',
      assignedTo: '',
      reason: '',
      by: ''
    });
    setRelocateMode(true);
  };

  return (
    <div className="container-fluid py-5 px-4">

      <PageHeader
        title="View Inventory Items"
        subtitle="Manage all registered items"
        icon="bi-list-check"
      />

      <div className="card shadow-lg border-0 rounded-4">
        <div className="card-body p-4">

          {/* Search and Sort Controls */}
          <div className="row g-3 mb-4">
            <div className="col-md-7">
              <input
                type="text"
                className="form-control"
                placeholder="Search by Item Name, Model, Serial Number, User or Vendor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-md-5">
              <select
                className="form-select"
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
              >
                <option value="name-asc">Item Name (A-Z)</option>
                <option value="name-desc">Item Name (Z-A)</option>
                <option value="price-high">Price (High to Low)</option>
                <option value="price-low">Price (Low to High)</option>
              </select>
            </div>
          </div>

          {selectedCategory && (
            <div className="alert alert-primary mb-3">
              Showing Items for:
              <strong> {selectedCategory}</strong>
              {" "}({filteredItems.length} Items)
            </div>
          )}

          {/* TABLE */}
          <div style={{ overflow: "auto", maxHeight: "70vh" }}>
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light sticky-top">
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>Item</th>
                  <th>User</th>
                  <th>Vendor</th>
                  <th>Invoice / Price</th>
                  <th>Dates</th>
                  <th>Notes</th>
                  <th style={{ width: 200 }}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-5">
                      <div className="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
                      Loading inventory items...
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">
                      No data available
                    </td>
                  </tr>
                ) : (
                  pagedItems.map((item, i) => (
                    <tr key={item.id || i}>
                      <td className="text-muted">{startIndex + i + 1}</td>

                      <td>
                        <div className="fw-semibold">{item.name}</div>
                        <div className="small text-muted">{item.model}</div>
                        <span className="badge bg-light text-dark border mt-1">
                          SN: {item.serialNumber}
                        </span>
                      </td>

                      <td>{item.user}</td>
                      <td>{item.vendor || '-'}</td>

                      <td>
                        <div>{item.invoice || '-'}</div>
                        <div className="small fw-semibold text-success">
                          {item.price ? `₹ ${Number(item.price).toLocaleString('en-IN')}` : '-'}
                        </div>
                      </td>

                      <td className="small">
                        <div>
                          <span className="text-muted">Purchased: </span>
                          {item.buyDate ? String(item.buyDate).slice(0, 10) : '-'}
                        </div>
                        <div>
                          <span className="text-muted">Registered: </span>
                          {item.registeredDate ? String(item.registeredDate).slice(0, 10) : '-'}
                        </div>
                      </td>

                      <td style={{ maxWidth: 200 }}>
                        <div className="text-truncate" title={item.extraDetails || ''}>
                          {item.extraDetails || '-'}
                        </div>
                      </td>

                      <td>
                        <div className="d-flex gap-1 flex-nowrap">
                          <button className="btn btn-sm btn-outline-primary" title="Edit" onClick={() => openEdit(item)}>
                            <i className="bi bi-pencil"></i>
                          </button>

                          <button className="btn btn-sm btn-danger" title="Delete" onClick={() => handleDelete(item)}>
                            <i className="bi bi-trash"></i>
                          </button>

                          <button className="btn btn-sm btn-warning" title="Relocate" onClick={() => openRelocate(item)}>
                            <i className="bi bi-arrow-left-right"></i>
                          </button>

                          <button
                            className="btn btn-sm btn-info"
                            title="History"
                            onClick={async () => {
                              try {
                                const res = await apiFetch(`/api/assets/${item.id}/relocations`);
                                const data = await res.json();

                                setSelectedItem({
                                  ...item,
                                  relocateHistory: data
                                });

                                setHistoryMode(true);

                              } catch (err) {
                                console.error("History Fetch Error:", err);
                              }
                            }}
                          >
                            <i className="bi bi-clock-history"></i>
                          </button>

                          {item.file && (
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              title="View file"
                              onClick={() =>
                                window.open(`${import.meta.env.VITE_API_URL}/uploads/${item.file}`, "_blank")
                              }
                            >
                              <i className="bi bi-paperclip"></i>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          {!loading && totalItems > 0 && (
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-3">
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted small">Rows per page:</span>
                <select
                  className="form-select form-select-sm"
                  style={{ width: 80 }}
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                >
                  {[10, 25, 50, 100].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span className="text-muted small ms-2">
                  Showing {startIndex + 1}–{Math.min(startIndex + pageSize, totalItems)} of {totalItems}
                </span>
              </div>

              <nav>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(1)}>«</button>
                  </li>
                  <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(currentPage - 1)}>Prev</button>
                  </li>

                  {getPageNumbers().map(p => (
                    <li key={p} className={`page-item ${p === currentPage ? 'active' : ''}`}>
                      <button className="page-link" onClick={() => setPage(p)}>{p}</button>
                    </li>
                  ))}

                  <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(currentPage + 1)}>Next</button>
                  </li>
                  <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(totalPages)}>»</button>
                  </li>
                </ul>
              </nav>
            </div>
          )}

        </div>
      </div>

      {/* ================= EDIT MODAL ================= */}
      {editMode && (
        <div className="modal d-block bg-dark bg-opacity-50">
          <div className="modal-dialog modal-lg">
            <div className="modal-content p-4">
              <h5 className="mb-3">Edit Inventory Item</h5>
              <div className="row g-3">
                {[
                  "name", "model", "serialNumber", "user",
                  "vendor", "price", "buyDate", "invoice",
                  "registeredDate", "extraDetails"
                ].map((key, i) => (
                  <div className="col-md-6" key={i}>
                    <label className="form-label text-capitalize">{key}</label>
                    <input
                      className="form-control"
                      value={form[key] || ''}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  </div>
                ))}

                <div className="col-12">
                  <label className="form-label">Upload File</label>
                  {selectedItem?.file && (
                    <div className="mb-2">
                      <small className="text-muted">Current file: </small>
                      <a
                        href={`${import.meta.env.VITE_API_URL}/uploads/${selectedItem.file}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View current file
                      </a>
                    </div>
                  )}
                  <input
                    type="file"
                    className="form-control"
                    onChange={(e) => setEditFile(e.target.files[0] || null)}
                  />
                  <small className="text-muted">Leave empty to keep the current file.</small>
                </div>
              </div>
              <div className="mt-3 text-end">
                <button className="btn btn-secondary me-2" onClick={() => setEditMode(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleEditSave}>Update</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= RELOCATE MODAL ================= */}
      {relocateMode && (
        <div className="modal d-block bg-dark bg-opacity-50">
          <div className="modal-dialog">
            <div className="modal-content p-4">
              <h5 className="mb-3">Relocate Item</h5>
              <div className="row g-2">
                <div className="col-6">
                  <input className="form-control" placeholder="From Location"
                    value={relocateForm.from}
                    onChange={(e) => setRelocateForm({ ...relocateForm, from: e.target.value })} />
                </div>
                <div className="col-6">
                  <input className="form-control" placeholder="To Location"
                    onChange={(e) => setRelocateForm({ ...relocateForm, to: e.target.value })} />
                </div>
                <div className="col-6">
                  <input className="form-control" placeholder="Assigned To"
                    onChange={(e) => setRelocateForm({ ...relocateForm, assignedTo: e.target.value })} />
                </div>
                <div className="col-6">
                  <input className="form-control" placeholder="Relocated By"
                    onChange={(e) => setRelocateForm({ ...relocateForm, by: e.target.value })} />
                </div>
                <div className="col-12">
                  <input className="form-control" placeholder="Reason"
                    onChange={(e) => setRelocateForm({ ...relocateForm, reason: e.target.value })} />
                </div>
              </div>
              <div className="text-end mt-3">
                <button className="btn btn-secondary me-2" onClick={() => setRelocateMode(false)}>Cancel</button>
                <button className="btn btn-warning" onClick={handleRelocate}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= HISTORY MODAL ================= */}
      {historyMode && (
        <div className="modal d-block bg-dark bg-opacity-50">
          <div className="modal-dialog modal-lg">
            <div className="modal-content p-4">
              <h5 className="mb-3">Relocation History</h5>
              <div style={{ overflowX: "auto" }}>
                <table className="table table-bordered text-nowrap">
                  <thead className="table-light">
                    <tr>
                      <th>From</th>
                      <th>To</th>
                      <th>Relocated By</th>
                      <th>Assigned To</th>
                      <th>Reason</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedItem?.relocateHistory?.length > 0 ? (
                      selectedItem.relocateHistory.map((h, i) => (
                        <tr key={i}>
                          <td>{h.fromLocation}</td>
                          <td>{h.toLocation}</td>
                          <td>{h.relocatedBy}</td>
                          <td>{h.assignedTo}</td>
                          <td>{h.reason}</td>
                          <td>{h.relocatedAt?.replace('T', ' ').slice(0, 16)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center text-muted">
                          No relocation history available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="text-end mt-3">
                <button className="btn btn-secondary" onClick={() => setHistoryMode(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}