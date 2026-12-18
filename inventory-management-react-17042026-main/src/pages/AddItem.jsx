import { apiFetch } from '../api';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

const BASE_CATEGORIES = [
  "Monitor", "CPU", "Keyboard Wire", "Keyboard Wireless",
  "Mouse Wire", "Mouse Wireless", "UPS", "Headphone",
  "Printer", "Scanner", "Access Points", "Network Switch",
  "SSD", "USB Storage", "Consumables"
];

const MAX_FILE_MB = 10;

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function AddItem() {
  const today = new Date().toISOString().split('T')[0];
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const emptyForm = (name = '') => ({
    name,
    model: '',
    serialNumber: '',
    user: '',
    vendor: '',
    price: '',
    buyDate: today,
    invoice: '',
    registeredDate: today,
    extraDetails: '',
    file: '',
  });

  const [step, setStep] = useState(1); // 1 = category, 2 = details, 3 = done
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [customCategories, setCustomCategories] = useState([]);

  const [existingAssets, setExistingAssets] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState('');
  const [filePreview, setFilePreview] = useState('');
  const [savedItem, setSavedItem] = useState(null);

  // Load this hospital's existing assets (used for categories and the duplicate serial check)
  useEffect(() => {
    apiFetch('/api/assets')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setExistingAssets(data);
      })
      .catch((err) => console.error('Could not load existing assets:', err));
  }, []);

  // Categories = default list + categories already used by this hospital + new ones added now
  const assetCategories = existingAssets.map((a) => a.itemName).filter(Boolean);
  const extraCategories = [...new Set([...assetCategories, ...customCategories])]
    .filter((c) => ![...BASE_CATEGORIES, 'Others'].some((d) => d.toLowerCase() === c.toLowerCase()))
    .sort((a, b) => a.localeCompare(b));
  const categories = [...BASE_CATEGORIES, ...extraCategories, 'Others'];

  // Image preview for the chosen file
  useEffect(() => {
    if (form.file && form.file.type && form.file.type.startsWith('image/')) {
      const url = URL.createObjectURL(form.file);
      setFilePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setFilePreview('');
  }, [form.file]);

  // Duplicate serial number check (same hospital only, because the list is hospital-wise)
  const serialKey = form.serialNumber.trim().toLowerCase();
  const duplicateAsset = serialKey
    ? existingAssets.find((a) => (a.serialNumber || '').trim().toLowerCase() === serialKey)
    : null;

  const handleCategorySelect = (cat) => {
    setForm({ ...form, name: cat });
    setStep(2);
  };

  const handleAddNewCategory = () => {
    const name = newCategoryName.trim();

    if (!name) {
      setCategoryError('Enter a category name');
      return;
    }

    if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      setCategoryError('This category already exists');
      return;
    }

    setCustomCategories((prev) => [...prev, name]);
    setForm({ ...form, name });
    setNewCategoryName('');
    setCategoryError('');
    setShowNewCategoryForm(false);
    setStep(2);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  // FILE HANDLING
  const handleFile = (file) => {
    setFileError('');
    if (!file) return;

    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setFileError(`File is too large. Maximum size is ${MAX_FILE_MB} MB.`);
      return;
    }
    setForm((f) => ({ ...f, file }));
  };

  const removeFile = () => {
    setForm((f) => ({ ...f, file: '' }));
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = () => {
    const found = {};
    if (!form.model.trim()) found.model = 'Model is required';
    if (!form.serialNumber.trim()) found.serialNumber = 'Serial number is required';
    if (!form.user.trim()) found.user = 'Assigned user is required';

    const price = String(form.price).trim();
    if (price !== '' && (isNaN(Number(price)) || Number(price) < 0)) {
      found.price = 'Enter a valid amount (numbers only)';
    }
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (duplicateAsset) {
      const proceed = window.confirm(
        `An item with serial number "${form.serialNumber.trim()}" is already registered:\n` +
        `${duplicateAsset.itemName} - ${duplicateAsset.model} (user: ${duplicateAsset.username})\n\n` +
        `Save this one anyway?`
      );
      if (!proceed) return;
    }

    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("itemName", form.name);
    formData.append("model", form.model.trim());
    formData.append("serialNumber", form.serialNumber.trim());
    formData.append("username", form.user.trim());
    formData.append("price", String(form.price).trim());
    formData.append("vendor", form.vendor.trim());
    formData.append("invoice_no", form.invoice.trim());
    formData.append("registered_on", form.registeredDate || "");
    formData.append("buyDate", form.buyDate || "");
    formData.append("extraDetails", form.extraDetails.trim());
    if (form.file) formData.append("file", form.file);

    try {
      const res = await apiFetch('/api/assets', {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error || 'Could not save the item. Please try again.');
        return;
      }

      if (data.asset) setExistingAssets((prev) => [...prev, data.asset]);
      setSavedItem(
        data.asset || {
          itemName: form.name,
          model: form.model,
          serialNumber: form.serialNumber,
        }
      );
      setStep(3);
    } catch (err) {
      console.error("Error:", err);
      setSubmitError('Could not reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // After saving: add another item of the same category.
  // Keeps model, vendor, price, invoice and dates (handy for bulk purchases); clears the rest.
  const addAnother = () => {
    setForm((f) => ({ ...f, serialNumber: '', user: '', extraDetails: '', file: '' }));
    setErrors({});
    setSubmitError('');
    setFileError('');
    setStep(2);
  };

  const startOver = () => {
    setForm(emptyForm());
    setErrors({});
    setSubmitError('');
    setFileError('');
    setStep(1);
  };

  const progressSteps = ['Category', 'Details', 'Done'];

  return (
    <div className="container py-5">

      <PageHeader
        title="Register New Inventory Item"
        subtitle="Add detailed information to update your inventory"
        icon="bi-box-seam"
      />

      <div className="row justify-content-center">
        <div className="col-lg-9 col-xl-7">

          <div className="card shadow-lg">
            <div className="card-body p-4">

              {/* PROGRESS BAR */}
              <div className="d-flex align-items-center mb-4 px-md-4">
                {progressSteps.map((label, i) => {
                  const n = i + 1;
                  const done = step > n;
                  const active = step === n;
                  const last = i === progressSteps.length - 1;

                  return (
                    <div
                      key={label}
                      className={`d-flex align-items-center ${last ? '' : 'flex-grow-1'}`}
                    >
                      <div className="d-flex flex-column align-items-center" style={{ minWidth: 64 }}>
                        <div
                          className={`rounded-circle d-flex align-items-center justify-content-center fw-bold ${
                            done || active ? 'bg-primary text-white' : 'bg-light text-muted border'
                          }`}
                          style={{ width: 34, height: 34 }}
                        >
                          {done ? <i className="bi bi-check-lg"></i> : n}
                        </div>
                        <small className={active ? 'fw-semibold' : 'text-muted'}>{label}</small>
                      </div>

                      {!last && (
                        <div
                          className="flex-grow-1 mx-2"
                          style={{
                            height: 3,
                            borderRadius: 2,
                            marginBottom: 20,
                            backgroundColor: step > n ? '#0d6efd' : '#dee2e6',
                          }}
                        ></div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* STEP 1: CATEGORY */}
              {step === 1 && (
                <>
                  <h4 className="text-center mb-4">Select Item Category</h4>
                  <div className="row g-3">
                    {categories.map((cat) => (
                      <div key={cat} className="col-6 col-md-4">
                        <button
                          type="button"
                          className="btn btn-outline-primary w-100 py-3"
                          onClick={() => handleCategorySelect(cat)}
                        >
                          {cat}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="row g-3 mt-2">
                    <div className="col-6 col-md-4">
                      <button
                        type="button"
                        className="btn btn-success w-100 py-3"
                        onClick={() => setShowNewCategoryForm(!showNewCategoryForm)}
                      >
                        <i className="bi bi-plus-lg"></i> New Category
                      </button>
                    </div>
                  </div>

                  {showNewCategoryForm && (
                    <div className="card mt-4 border-success">
                      <div className="card-body">
                        <h6 className="mb-3">Create New Category</h6>
                        <div className="d-flex gap-2">
                          <input
                            type="text"
                            className={`form-control ${categoryError ? 'is-invalid' : ''}`}
                            placeholder="Enter category name..."
                            value={newCategoryName}
                            onChange={(e) => {
                              setNewCategoryName(e.target.value);
                              setCategoryError('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleAddNewCategory();
                            }}
                            maxLength={50}
                          />
                          <button
                            type="button"
                            className="btn btn-success"
                            onClick={handleAddNewCategory}
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => {
                              setShowNewCategoryForm(false);
                              setNewCategoryName('');
                              setCategoryError('');
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                        {categoryError && (
                          <div className="text-danger small mt-2">{categoryError}</div>
                        )}
                        <small className="text-muted d-block mt-2">
                          {newCategoryName.length}/50 characters
                        </small>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* STEP 2: DETAILS */}
              {step === 2 && (
                <form onSubmit={handleSubmit} noValidate>

                  {submitError && (
                    <div className="alert alert-danger">{submitError}</div>
                  )}

                  {/* BASIC */}
                  <h5 className="mb-3">Basic Information</h5>
                  <div className="row g-3">

                    <div className="col-md-6">
                      <label className="form-label">Item Name</label>
                      <input className="form-control" value={form.name} readOnly />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Model *</label>
                      <input
                        name="model"
                        className={`form-control ${errors.model ? 'is-invalid' : ''}`}
                        value={form.model}
                        onChange={handleChange}
                      />
                      {errors.model && <div className="invalid-feedback">{errors.model}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Serial Number *</label>
                      <input
                        name="serialNumber"
                        className={`form-control ${errors.serialNumber ? 'is-invalid' : ''}`}
                        value={form.serialNumber}
                        onChange={handleChange}
                      />
                      {errors.serialNumber && (
                        <div className="invalid-feedback">{errors.serialNumber}</div>
                      )}
                      {duplicateAsset && (
                        <div className="alert alert-warning py-2 px-3 mt-2 mb-0 small">
                          <i className="bi bi-exclamation-triangle me-1"></i>
                          This serial number is already registered:{' '}
                          <strong>{duplicateAsset.itemName} - {duplicateAsset.model}</strong>
                          {duplicateAsset.username ? ` (user: ${duplicateAsset.username})` : ''}
                        </div>
                      )}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Assigned User *</label>
                      <input
                        name="user"
                        className={`form-control ${errors.user ? 'is-invalid' : ''}`}
                        value={form.user}
                        onChange={handleChange}
                      />
                      {errors.user && <div className="invalid-feedback">{errors.user}</div>}
                    </div>
                  </div>

                  {/* PURCHASE */}
                  <h5 className="mt-4">Purchase Details</h5>
                  <div className="row g-3">

                    <div className="col-md-6">
                      <label className="form-label">Vendor / Supplier</label>
                      <input name="vendor" className="form-control" value={form.vendor} onChange={handleChange} />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Purchase Price</label>
                      <input
                        name="price"
                        className={`form-control ${errors.price ? 'is-invalid' : ''}`}
                        value={form.price}
                        onChange={handleChange}
                        inputMode="decimal"
                      />
                      {errors.price && <div className="invalid-feedback">{errors.price}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Purchase Date</label>
                      <input type="date" name="buyDate" className="form-control" value={form.buyDate} max={today} onChange={handleChange} />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Invoice Number</label>
                      <input name="invoice" className="form-control" value={form.invoice} onChange={handleChange} />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Registered On</label>
                      <input type="date" name="registeredDate" className="form-control" value={form.registeredDate} max={today} onChange={handleChange} />
                    </div>
                  </div>

                  {/* DOCUMENT */}
                  <h5 className="mt-4">Supporting Documents & Additional Notes</h5>
                  <div className="row g-3">

                    <div className="col-md-6">
                      <label className="form-label">Upload Supporting Document</label>

                      <input
                        ref={fileInputRef}
                        type="file"
                        className="d-none"
                        onChange={(e) => handleFile(e.target.files[0])}
                      />

                      {!form.file ? (
                        <div
                          className="border rounded-3 text-center p-4"
                          style={{
                            borderStyle: 'dashed',
                            borderWidth: 2,
                            borderColor: dragOver ? '#0d6efd' : '#adb5bd',
                            backgroundColor: dragOver ? '#e7f1ff' : '#f8f9fa',
                            cursor: 'pointer',
                          }}
                          onClick={() => fileInputRef.current && fileInputRef.current.click()}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOver(true);
                          }}
                          onDragLeave={() => setDragOver(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOver(false);
                            handleFile(e.dataTransfer.files[0]);
                          }}
                        >
                          <i className="bi bi-cloud-arrow-up fs-2 text-primary"></i>
                          <div className="fw-semibold">Drag and drop a file here</div>
                          <div className="small text-muted">or click to browse (max {MAX_FILE_MB} MB)</div>
                        </div>
                      ) : (
                        <div className="border rounded-3 p-3 d-flex align-items-center gap-3">
                          {filePreview ? (
                            <img
                              src={filePreview}
                              alt="Preview"
                              className="rounded"
                              style={{ width: 64, height: 64, objectFit: 'cover' }}
                            />
                          ) : (
                            <div className="text-primary fs-1">
                              <i className="bi bi-file-earmark-text"></i>
                            </div>
                          )}
                          <div className="flex-grow-1" style={{ minWidth: 0 }}>
                            <div className="fw-semibold text-truncate">{form.file.name}</div>
                            <small className="text-muted">{formatSize(form.file.size)}</small>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            title="Remove file"
                            onClick={removeFile}
                          >
                            <i className="bi bi-x-lg"></i>
                          </button>
                        </div>
                      )}

                      {fileError && <div className="text-danger small mt-1">{fileError}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Additional Details / Remarks</label>
                      <textarea
                        name="extraDetails"
                        className="form-control"
                        rows={4}
                        value={form.extraDetails}
                        onChange={handleChange}
                      ></textarea>
                    </div>
                  </div>

                  <div className="d-flex gap-3 mt-4">
                    <button type="button" className="btn btn-secondary w-50" onClick={() => setStep(1)} disabled={isSubmitting}>Back</button>
                    <button className="btn btn-primary w-50" disabled={isSubmitting}>
                      {isSubmitting ? 'Saving...' : 'Save Item'}
                    </button>
                  </div>

                </form>
              )}

              {/* STEP 3: SAVED */}
              {step === 3 && savedItem && (
                <div className="text-center py-4">
                  <div className="text-success mb-3" style={{ fontSize: '4rem' }}>
                    <i className="bi bi-check-circle-fill"></i>
                  </div>
                  <h4 className="mb-1">Item saved successfully</h4>
                  <p className="text-muted mb-4">
                    {savedItem.itemName} · {savedItem.model} · SN: {savedItem.serialNumber}
                  </p>

                  <div className="d-flex flex-wrap justify-content-center gap-2">
                    <button className="btn btn-primary" onClick={addAnother}>
                      <i className="bi bi-plus-circle me-2"></i>
                      Add another {savedItem.itemName}
                    </button>
                    <button className="btn btn-outline-primary" onClick={startOver}>
                      Choose a different category
                    </button>
                    <button className="btn btn-outline-secondary" onClick={() => navigate('/view-items')}>
                      View items
                    </button>
                    <button className="btn btn-outline-secondary" onClick={() => navigate('/dashboard')}>
                      Dashboard
                    </button>
                  </div>

                  <p className="small text-muted mt-3 mb-0">
                    "Add another" keeps the model, vendor, price, invoice and dates, and clears the serial number, user, notes and file.
                  </p>
                </div>
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}