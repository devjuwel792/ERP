import { useState, type FormEvent } from 'react';
import { useCreateCompanyMutation } from './organizationApi';

export function CompanyForm() {
  const [createCompany, { isLoading }] = useCreateCompanyMutation();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [currencyCode, setCurrencyCode] = useState('BDT');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await createCompany({
        tenantId: '00000000-0000-0000-0000-000000000001',
        name,
        code,
        taxNumber,
        currencyCode
      }).unwrap();
      setFeedback(`✅ ${res.message || 'Company created successfully!'}`);
      setName('');
      setCode('');
      setTaxNumber('');
    } catch (err: any) {
      setFeedback(`❌ Error: ${err?.data?.message || 'Failed to create company'}`);
    }
  };

  return (
    <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '1.5rem' }}>
      <h3 style={{ marginTop: 0, color: '#1e293b' }}>Add New Company</h3>
      {feedback && <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>{feedback}</p>}
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem', maxWidth: '400px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: '#475569' }}>Company Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: '#475569' }}>Company Code</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: '#475569' }}>Tax Number / BIN</label>
          <input
            type="text"
            value={taxNumber}
            onChange={(e) => setTaxNumber(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: '#475569' }}>Currency</label>
          <select
            value={currencyCode}
            onChange={(e) => setCurrencyCode(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          >
            <option value="BDT">BDT (৳)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={isLoading}
          style={{
            padding: '0.6rem 1.2rem',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          {isLoading ? 'Creating...' : 'Create Company'}
        </button>
      </form>
    </div>
  );
}

