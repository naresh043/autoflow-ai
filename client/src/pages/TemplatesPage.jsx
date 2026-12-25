import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, ArrowRight } from 'lucide-react';
import AppShell from '../components/AppShell';
import WorkflowModal from '../components/WorkflowModal';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

export default function TemplatesPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api
      .get('/api/templates')
      .then((res) => setTemplates(res.items || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSave = async (payload) => {
    await api.post('/api/workflows', payload);
    showToast(`Workflow "${payload.name}" created from template`);
    navigate('/workflows');
  };

  return (
    <AppShell
      title="Workflow Templates"
      subtitle="Launch pre-configured Gmail, Calendar reminder, and To-Do automations in one click."
    >
      {loading ? (
        <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
          Loading templates...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map((tpl) => (
            <article
              key={tpl.id}
              className="rounded-md bg-surface-container border border-outline hover:border-primary/45 p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Layers className="w-3.5 h-3.5 text-primary-tint" />
                    {tpl.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary-tint text-[10px] font-medium">
                    {tpl.badge}
                  </span>
                </div>
                <h3 className="font-headline font-semibold text-base text-on-surface-container">
                  {tpl.name}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">{tpl.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(tpl.actions || []).map((a) => (
                    <span
                      key={a}
                      className="px-2 py-0.5 rounded-full bg-surface border border-outline font-mono text-[10px] text-on-surface-variant"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelected(tpl)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary/15 hover:bg-primary text-primary-tint hover:text-on-primary border border-primary/35 font-label font-semibold text-xs transition-colors"
              >
                Use Template <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      )}

      <WorkflowModal
        open={Boolean(selected)}
        initialData={
          selected
            ? {
                name: selected.name,
                description: selected.description,
                triggerType: selected.triggerType,
                triggerValue: selected.triggerValue,
                actions: selected.actions,
                active: true,
              }
            : null
        }
        onClose={() => setSelected(null)}
        onSave={handleSave}
      />
    </AppShell>
  );
}
