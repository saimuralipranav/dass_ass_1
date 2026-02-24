import React, { useState } from 'react';
import Navbar from '../common/Navbar';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const CreateEvent = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'Normal',
    eligibility: 'All',
    registrationDeadline: '',
    startDate: '',
    endDate: '',
    registrationLimit: '',
    registrationFee: 0,
    tags: '',
    customForm: [],
    // Merchandise-specific fields
    merchandiseVariants: [],
    paymentMode: '',
    upiId: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // State for adding merchandise variants
  const [currentVariant, setCurrentVariant] = useState({
    size: '',
    color: '',
    price: '',
    stock: ''
  });

  const [currentCustomField, setCurrentCustomField] = useState({
    fieldLabel: '',
    fieldType: 'text',
    fieldOptions: '',
    isRequired: false,
    placeholder: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Reset merchandise-specific fields when switching to Normal
    if (name === 'type' && value === 'Normal') {
      setFormData(prev => ({
        ...prev,
        merchandiseVariants: [],
        paymentMode: '',
        upiId: '',
        registrationFee: 0
      }));
    }
    // Reset registration fee when switching to Merchandise
    if (name === 'type' && value === 'Merchandise') {
      setFormData(prev => ({
        ...prev,
        registrationFee: 0
      }));
    }
  };
  
  const handleVariantChange = (e) => {
    setCurrentVariant({ ...currentVariant, [e.target.name]: e.target.value });
  };
  
  const addVariant = () => {
    if (!currentVariant.size || !currentVariant.color || !currentVariant.price || !currentVariant.stock) {
      alert('Please fill all variant fields');
      return;
    }
    
    setFormData({
      ...formData,
      merchandiseVariants: [...formData.merchandiseVariants, {
        ...currentVariant,
        price: parseFloat(currentVariant.price),
        stock: parseInt(currentVariant.stock)
      }]
    });
    
    setCurrentVariant({ size: '', color: '', price: '', stock: '' });
  };
  
  const removeVariant = (index) => {
    setFormData({
      ...formData,
      merchandiseVariants: formData.merchandiseVariants.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // Validate merchandise variants if merchandise event
      if (formData.type === 'Merchandise' && formData.merchandiseVariants.length === 0) {
        setMessage({ type: 'error', text: 'Please add at least one merchandise variant' });
        setLoading(false);
        return;
      }

      if (formData.type === 'Normal' && formData.customForm.length === 0) {
        setMessage({ type: 'error', text: 'Please add at least one custom registration field for normal events' });
        setLoading(false);
        return;
      }
      
      // Convert tags string to array
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      
      const eventData = {
        name: formData.name,
        description: formData.description,
        type: formData.type,
        eligibility: formData.eligibility,
        registrationDeadline: formData.type === 'Merchandise' ? formData.startDate : formData.registrationDeadline,
        startDate: formData.startDate,
        endDate: formData.endDate,
        registrationLimit: parseInt(formData.registrationLimit),
        tags: tagsArray
      };
      
      // Add type-specific fields
      if (formData.type === 'Normal') {
        eventData.registrationFee = parseFloat(formData.registrationFee);
        eventData.customForm = formData.customForm.map((field, index) => ({
          ...field,
          order: index + 1,
          fieldId: field.fieldId || `field-${index + 1}`
        }));
      } else if (formData.type === 'Merchandise') {
        eventData.merchandiseVariants = formData.merchandiseVariants;
        eventData.paymentMode = formData.paymentMode;
        eventData.upiId = formData.upiId;
      }

      const response = await api.post('/organizer/events', eventData);
      
      setMessage({ 
        type: 'success', 
        text: `Event "${response.data.event.name}" created successfully! Status: ${response.data.event.status}` 
      });

      // Reset form
      setFormData({
        name: '',
        description: '',
        type: 'Normal',
        eligibility: 'All',
        registrationDeadline: '',
        startDate: '',
        endDate: '',
        registrationLimit: '',
        registrationFee: 0,
        tags: '',
        customForm: [],
        merchandiseVariants: [],
        paymentMode: '',
        upiId: ''
      });

      setCurrentCustomField({
        fieldLabel: '',
        fieldType: 'text',
        fieldOptions: '',
        isRequired: false,
        placeholder: ''
      });

      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        navigate('/organizer/dashboard');
      }, 2000);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Failed to create event'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Create New Event</h1>
          <p className="text-gray-600 mb-6">Events are created in Draft status. You can publish them later.</p>

          {message.text && (
            <div className={`mb-4 p-4 rounded ${
              message.type === 'success' 
                ? 'bg-green-100 border border-green-400 text-green-700' 
                : 'bg-red-100 border border-red-400 text-red-700'
            }`}>
              {message.text}
            </div>
          )}

          <div className="bg-white rounded-lg shadow p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div>
                <h2 className="text-xl font-bold mb-4">Basic Information</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-700 mb-2">Event Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                      placeholder="e.g., Web Development Workshop"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 mb-2">Description *</label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      rows="4"
                      className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                      placeholder="Describe your event..."
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-gray-700 mb-2">Event Type *</label>
                      <select
                        name="type"
                        value={formData.type}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="Normal">Normal Event</option>
                        <option value="Merchandise">Merchandise</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-gray-700 mb-2">Eligibility *</label>
                      <select
                        name="eligibility"
                        value={formData.eligibility}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="All">All Participants</option>
                        <option value="IIIT">IIIT Only</option>
                        <option value="Non-IIIT">Non-IIIT Only</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Date & Time */}
              <div>
                <h2 className="text-xl font-bold mb-4">Date & Time</h2>
                
                <div className="grid grid-cols-3 gap-4">
                  {formData.type !== 'Merchandise' && (
                    <div>
                      <label className="block text-gray-700 mb-2">Registration Deadline *</label>
                      <input
                        type="datetime-local"
                        name="registrationDeadline"
                        value={formData.registrationDeadline}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-gray-700 mb-2">Start Date *</label>
                    <input
                      type="datetime-local"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 mb-2">End Date *</label>
                    <input
                      type="datetime-local"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    />
                  </div>
                </div>

                {formData.type === 'Merchandise' && (
                  <p className="text-sm text-gray-500 mt-2">
                    Registration stays open until the start time for merchandise events.
                  </p>
                )}
              </div>

              {/* Registration Details - Conditional based on type */}
              <div>
                <h2 className="text-xl font-bold mb-4">
                  {formData.type === 'Normal' ? 'Registration Details' : 'Merchandise Details'}
                </h2>
                
                {formData.type === 'Normal' ? (
                  // Normal Event Fields
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-gray-700 mb-2">Registration Limit *</label>
                      <input
                        type="number"
                        name="registrationLimit"
                        value={formData.registrationLimit}
                        onChange={handleChange}
                        min="1"
                        className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                        placeholder="e.g., 50"
                      />
                    </div>

                    <div>
                      <label className="block text-gray-700 mb-2">Registration Fee (₹) *</label>
                      <input
                        type="number"
                        name="registrationFee"
                        value={formData.registrationFee}
                        onChange={handleChange}
                        min="0"
                        step="0.01"
                        className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                        placeholder="0 for free events"
                      />
                    </div>
                  </div>
                ) : (
                  // Merchandise Event Fields
                  <div className="space-y-4">
                    <div>
                      <label className="block text-gray-700 mb-2">Stock Limit (Total Items) *</label>
                      <input
                        type="number"
                        name="registrationLimit"
                        value={formData.registrationLimit}
                        onChange={handleChange}
                        min="1"
                        className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                        placeholder="e.g., 100"
                      />
                      <p className="text-sm text-gray-500 mt-1">Total maximum items that can be ordered</p>
                    </div>
                    
                    {/* Payment Details */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-gray-700 mb-2">Payment Mode *</label>
                        <select
                          name="paymentMode"
                          value={formData.paymentMode}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                          required
                        >
                          <option value="">Select payment mode</option>
                          <option value="UPI">UPI</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="Cash">Cash</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-gray-700 mb-2">UPI ID {formData.paymentMode === 'UPI' && '*'}</label>
                        <input
                          type="text"
                          name="upiId"
                          value={formData.upiId}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                          required={formData.paymentMode === 'UPI'}
                          placeholder="yourname@upi"
                        />
                      </div>
                    </div>

                    {/* Merchandise Variants */}
                    <div className="border rounded p-4 bg-gray-50">
                      <h3 className="font-bold text-gray-800 mb-3">Merchandise Variants *</h3>
                      
                      {/* Add Variant Form */}
                      <div className="grid grid-cols-4 gap-3 mb-3">
                        <input
                          type="text"
                          name="size"
                          value={currentVariant.size}
                          onChange={handleVariantChange}
                          placeholder="Size (e.g., M, L, XL)"
                          className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <input
                          type="text"
                          name="color"
                          value={currentVariant.color}
                          onChange={handleVariantChange}
                          placeholder="Color (e.g., Red)"
                          className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <input
                          type="number"
                          name="price"
                          value={currentVariant.price}
                          onChange={handleVariantChange}
                          placeholder="Price (₹)"
                          min="0"
                          step="0.01"
                          className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <input
                          type="number"
                          name="stock"
                          value={currentVariant.stock}
                          onChange={handleVariantChange}
                          placeholder="Stock"
                          min="0"
                          className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      
                      <button
                        type="button"
                        onClick={addVariant}
                        className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition text-sm"
                      >
                        + Add Variant
                      </button>
                      
                      {/* Display Added Variants */}
                      {formData.merchandiseVariants.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-semibold text-gray-700 mb-2">Added Variants ({formData.merchandiseVariants.length}):</p>
                          <div className="space-y-2">
                            {formData.merchandiseVariants.map((variant, index) => (
                              <div key={index} className="flex items-center justify-between bg-white p-3 rounded border">
                                <div className="flex gap-4 text-sm">
                                  <span><strong>Size:</strong> {variant.size}</span>
                                  <span><strong>Color:</strong> {variant.color}</span>
                                  <span><strong>Price:</strong> ₹{variant.price}</span>
                                  <span><strong>Stock:</strong> {variant.stock}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeVariant(index)}
                                  className="text-red-600 hover:text-red-800 font-medium text-sm"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {formData.merchandiseVariants.length === 0 && (
                        <p className="text-sm text-gray-500 mt-2">No variants added yet. Please add at least one variant.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Tags */}
              {formData.type === 'Normal' && (
                <div>
                  <h2 className="text-xl font-bold mb-4">Custom Registration Form Builder</h2>

                  <div className="border rounded p-4 bg-gray-50 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Field label (e.g., GitHub Profile)"
                        value={currentCustomField.fieldLabel}
                        onChange={(e) => setCurrentCustomField(prev => ({ ...prev, fieldLabel: e.target.value }))}
                        className="px-3 py-2 border rounded"
                      />
                      <select
                        value={currentCustomField.fieldType}
                        onChange={(e) => setCurrentCustomField(prev => ({ ...prev, fieldType: e.target.value }))}
                        className="px-3 py-2 border rounded"
                      >
                        <option value="text">Text</option>
                        <option value="email">Email</option>
                        <option value="number">Number</option>
                        <option value="tel">Phone</option>
                        <option value="textarea">Textarea</option>
                        <option value="select">Dropdown</option>
                        <option value="checkbox">Checkbox</option>
                        <option value="radio">Radio</option>
                        <option value="file">File Upload</option>
                        <option value="date">Date</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Placeholder (optional)"
                      value={currentCustomField.placeholder}
                      onChange={(e) => setCurrentCustomField(prev => ({ ...prev, placeholder: e.target.value }))}
                      className="w-full px-3 py-2 border rounded"
                    />

                    {['select', 'radio', 'checkbox'].includes(currentCustomField.fieldType) && (
                      <input
                        type="text"
                        placeholder="Options (comma-separated)"
                        value={currentCustomField.fieldOptions}
                        onChange={(e) => setCurrentCustomField(prev => ({ ...prev, fieldOptions: e.target.value }))}
                        className="w-full px-3 py-2 border rounded"
                      />
                    )}

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={currentCustomField.isRequired}
                        onChange={(e) => setCurrentCustomField(prev => ({ ...prev, isRequired: e.target.checked }))}
                      />
                      Required field
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        if (!currentCustomField.fieldLabel.trim()) {
                          alert('Please enter field label');
                          return;
                        }
                        if (
                          ['select', 'radio', 'checkbox'].includes(currentCustomField.fieldType) &&
                          !currentCustomField.fieldOptions.trim()
                        ) {
                          alert('Please provide options for this field type');
                          return;
                        }

                        const newField = {
                          fieldId: `field-${Date.now()}`,
                          fieldLabel: currentCustomField.fieldLabel.trim(),
                          fieldType: currentCustomField.fieldType,
                          fieldOptions: ['select', 'radio', 'checkbox'].includes(currentCustomField.fieldType)
                            ? currentCustomField.fieldOptions.split(',').map((item) => item.trim()).filter(Boolean)
                            : [],
                          isRequired: currentCustomField.isRequired,
                          placeholder: currentCustomField.placeholder.trim(),
                          order: formData.customForm.length + 1
                        };

                        setFormData(prev => ({ ...prev, customForm: [...prev.customForm, newField] }));
                        setCurrentCustomField({
                          fieldLabel: '',
                          fieldType: 'text',
                          fieldOptions: '',
                          isRequired: false,
                          placeholder: ''
                        });
                      }}
                      className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                    >
                      + Add Form Field
                    </button>
                  </div>

                  <div className="mt-4 space-y-2">
                    {formData.customForm.map((field, index) => (
                      <div key={field.fieldId} className="bg-white border rounded p-3 flex items-center justify-between">
                        <div>
                          <p className="font-semibold">{index + 1}. {field.fieldLabel}</p>
                          <p className="text-sm text-gray-600">
                            {field.fieldType} {field.isRequired ? '(Required)' : '(Optional)'}
                          </p>
                        </div>
                        <div className="flex gap-2 text-sm">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => {
                              const fields = [...formData.customForm];
                              [fields[index - 1], fields[index]] = [fields[index], fields[index - 1]];
                              setFormData(prev => ({ ...prev, customForm: fields }));
                            }}
                            className="px-2 py-1 border rounded disabled:opacity-40"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={index === formData.customForm.length - 1}
                            onClick={() => {
                              const fields = [...formData.customForm];
                              [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]];
                              setFormData(prev => ({ ...prev, customForm: fields }));
                            }}
                            className="px-2 py-1 border rounded disabled:opacity-40"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({
                              ...prev,
                              customForm: prev.customForm.filter((item) => item.fieldId !== field.fieldId)
                            }))}
                            className="px-2 py-1 border rounded text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-gray-700 mb-2">Tags (comma-separated)</label>
                <input
                  type="text"
                  name="tags"
                  value={formData.tags}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="e.g., workshop, technical, coding"
                />
                <p className="text-sm text-gray-500 mt-1">Separate tags with commas</p>
              </div>

              {/* Submit Button */}
              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-primary text-white py-3 rounded hover:bg-blue-600 transition disabled:opacity-50 font-semibold"
                >
                  {loading ? 'Creating Event...' : 'Create Event (Draft)'}
                </button>
                
                <button
                  type="button"
                  onClick={() => navigate('/organizer/dashboard')}
                  className="px-6 py-3 border border-gray-300 rounded hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>

          <div className="mt-4 bg-blue-50 border-l-4 border-blue-400 p-4">
            <p className="text-sm text-blue-700 mb-2">
              <strong>Note:</strong> Events are created in <strong>Draft</strong> status. 
              You can edit them and publish when ready from your dashboard.
            </p>
            {formData.type === 'Merchandise' && (
              <div className="mt-2 text-sm text-blue-700">
                <p><strong>💡 Merchandise Tips:</strong></p>
                <ul className="list-disc list-inside ml-2 mt-1 space-y-1">
                  <li>Add multiple variants with different sizes, colors, and prices</li>
                  <li>Each variant has its own stock limit</li>
                  <li>Participants will upload payment proof after ordering</li>
                  <li>You'll need to approve each order before stock is deducted</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateEvent;