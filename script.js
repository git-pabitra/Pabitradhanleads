// script.js – robust handling for the "Get Free Consultation" button and Supabase integration

// Publishable Supabase key (public – safe to expose in client code)
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_b90O2oQenZ04Cc0bDldw5A_49W2Bmln";

// Supabase REST endpoint for inserting leads
const SUPABASE_LEADS_ENDPOINT = "https://gfiallpqpmcdehxntlzc.supabase.co/rest/v1/leads";

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('leadForm');
  const submitBtn = document.getElementById('submitBtn');
  const statusEl = document.getElementById('formStatus');

  // Helper to show/hide error messages near each input
  const setError = (input, message) => {
  if (!input || !input.parentElement) return; // Guard against undefined inputs or missing parent
  const errorEl = input.parentElement.querySelector('.error-msg');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.style.visibility = message ? 'visible' : 'hidden';
  }
  input.classList.toggle('invalid', !!message);
};

  // Validation rules – return empty string if OK, else error text
  const validators = {
    fullName: val => val.trim() ? '' : 'Full name is required.',
    mobileNumber: val => /^[6-9]\d{9}$/.test(val) ? '' : 'Enter a valid 10‑digit Indian mobile number.',
    age: val => {
      const n = Number(val);
      return n >= 18 && n <= 100 ? '' : 'Age must be between 18 and 100.';
    },
    email: val => {
      if (!val) return '';
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val) ? '' : 'Enter a valid email address.';
    },
    interests: () => {
      const checked = form.querySelectorAll('input[name="interests"]:checked');
      return checked.length ? '' : 'Select at least one interest.';
    },
    consent: () => {
      const consent = form.querySelector('#consent');
      return consent && consent.checked ? '' : 'You must agree before submitting.';
    }
  };

  // Validate a single field (or the special cases interests/consent)
  const validateField = name => {
    const input = form.elements[name];
    let msg = '';
    if (input) {
      const fn = validators[name];
      if (fn) msg = fn(input.value);
      setError(input, msg);
    } else if (validators[name]) {
      // interests or consent have no direct input element
      msg = validators[name]();
      if (name === 'interests') {
        const errEl = form.querySelector('.interests-group .error-msg');
        if (errEl) {
          errEl.textContent = msg;
          errEl.style.visibility = msg ? 'visible' : 'hidden';
        }
      } else if (name === 'consent') {
        const errEl = form.querySelector('.consent-group .error-msg');
        if (errEl) {
          errEl.textContent = msg;
          errEl.style.visibility = msg ? 'visible' : 'hidden';
        }
      }
    }
    return !msg;
  };

  // Attach blur validation for regular inputs
  ['fullName', 'mobileNumber', 'age', 'email'].forEach(name => {
    const el = form.elements[name];
    if (el) el.addEventListener('blur', () => validateField(name));
  });

  // Submit handler
  form.addEventListener('submit', async e => {
    e.preventDefault();

    const fieldsToValidate = ['fullName', 'mobileNumber', 'age', 'email', 'interests', 'consent'];
    const allValid = fieldsToValidate.every(validateField);
    if (!allValid) {
      statusEl.textContent = 'Please fix the errors above.';
      statusEl.className = 'status-message error';
      return;
    }

    // Prevent double clicks
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    statusEl.textContent = '';

    // Build payload safely – add optional properties only when they have a value
    const payload = {
      full_name: form.fullName.value.trim(),
      mobile_number: form.mobileNumber.value.trim(),
      age: Number(form.age.value),
      interests: Array.from(form.querySelectorAll('input[name="interests"]:checked')).map(cb => cb.value),
      consent: form.consent.checked,
      preferred_contact_method: form.contactMethod.value,
      preferred_contact_time: form.contactTime.value
    };
    // optional fields
    if (form.email.value.trim()) payload.email = form.email.value.trim();
    if (form.city.value.trim()) payload.city = form.city.value.trim();
    if (form.monthlyBudget.value) payload.monthly_budget = form.monthlyBudget.value;

    try {
      const response = await fetch(SUPABASE_LEADS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY,
          'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        },
        body: JSON.stringify(payload)
      });

      // Log status and response text for debugging
      console.log('Supabase response status:', response.status);
      const responseText = await response.text();
      console.log('Supabase response body:', responseText);


      if (response.status === 201) {
        statusEl.textContent = 'Thank You! Your request has been submitted successfully. Our team will contact you soon.';
        statusEl.className = 'status-message success';
        form.reset();
        // Refresh the page after a short delay so the user sees the thank‑you message
        setTimeout(() => {
          location.reload();
        }, 2000);
      } else {
        let errMsg = '';
        try { const err = await response.json(); errMsg = err.message || JSON.stringify(err); } catch (_) {}
        statusEl.textContent = `We couldn't submit your request right now. ${errMsg}`;
        statusEl.className = 'status-message error';
      }
    } catch (netErr) {
      console.error('Network error:', netErr);
      statusEl.textContent = "We couldn't submit your request right now. Please try again in a moment.";
      statusEl.className = 'status-message error';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Get Free Consultation';
    }
  });
});
