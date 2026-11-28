// script.js – improved handling for the "Get Free Consultation" button and validation

// Publishable Supabase key (public – safe to expose in client code)
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_b90O2oQenZ04Cc0bDldw5A_49W2Bmln";

// Supabase REST endpoint for inserting leads
const SUPABASE_LEADS_ENDPOINT = "https://gfiallpqpmcdehxntlzc.supabase.co/rest/v1/leads";

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('leadForm');
  const submitBtn = document.getElementById('submitBtn');
  const statusEl = document.getElementById('formStatus');

  // Helper: display or hide an error message for a field
  const setError = (input, message) => {
    const errorEl = input.parentElement.querySelector('.error-msg');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.style.visibility = message ? 'visible' : 'hidden';
    }
    input.classList.toggle('invalid', !!message);
  };

  // Validation functions that return an empty string on success or an error message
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

  // Run validation for a given field name (or special cases interests/consent)
  const validate = name => {
    const input = form.elements[name];
    let message = '';
    if (input) {
      // Regular input field
      const validator = validators[name];
      if (validator) message = validator(input.value);
    } else if (validators[name]) {
      // interests or consent – no direct form element
      message = validators[name]();
    }
    if (input) setError(input, message);
    return !message;
  };

  // Attach simple blur validation for text/number inputs
  ['fullName', 'mobileNumber', 'age', 'email'].forEach(name => {
    const el = form.elements[name];
    if (el) {
      el.addEventListener('blur', () => validate(name));
    }
  });

  // Form submission
  form.addEventListener('submit', async e => {
    e.preventDefault();

    // Validate all fields
    const fieldsToCheck = ['fullName', 'mobileNumber', 'age', 'email', 'interests', 'consent'];
    const allValid = fieldsToCheck.every(validate);

    if (!allValid) {
      statusEl.textContent = 'Please fix the errors above.';
      statusEl.className = 'status-message error';
      return;
    }

    // Disable button to avoid duplicate clicks
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    statusEl.textContent = '';

    // Build payload matching Supabase column names
    const payload = {
      full_name: form.fullName.value.trim(),
      mobile_number: form.mobileNumber.value.trim(),
      age: Number(form.age.value),
      interests: Array.from(form.querySelectorAll('input[name="interests"]:checked')).map(cb => cb.value),
      consent: true,
      // optional fields – add only if they have a value
      ...(form.email.value.trim() && { email: form.email.value.trim() }),
      ...(form.city.value.trim() && { city: form.city.value.trim() }),
      ...(form.monthlyBudget.value && { monthly_budget: form.monthlyBudget.value }),
      preferred_contact_method: form.contactMethod.value,
      preferred_contact_time: form.contactTime.value
    };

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

      if (response.status === 201) {
        statusEl.textContent = 'Thank You! Your request has been submitted successfully. Our team will contact you soon.';
        statusEl.className = 'status-message success';
        form.reset();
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
