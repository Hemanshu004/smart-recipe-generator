// frontend/src/components/RecipeDetail.js
import React, { useRef, useState, useMemo } from 'react';
import html2pdf from 'html2pdf.js';

function safeNumber(n) {
  if (n == null) return null;
  const v = Number(n);
  return Number.isFinite(v) ? v : null;
}

function formatQty(q) {
  if (q == null) return '';
  if (Math.abs(q - Math.round(q)) < 0.001) return String(Math.round(q));
  return (Math.round(q * 100) / 100).toString();
}

export default function RecipeDetail({ recipe, onClose, servings = 1 }) {
  const pdfRef = useRef();
  const [stepIndex, setStepIndex] = useState(0);
  const [stepMode, setStepMode] = useState(false);

  if (!recipe) return null;

  const baseServings = recipe.servings || 1;
  const scaleFactor = servings / baseServings;

  const scaledIngredients = useMemo(() => {
    if (!recipe.ingredients || !Array.isArray(recipe.ingredients)) return [];
    return recipe.ingredients.map(ing => {
      const qtyNum = safeNumber(ing.qty);
      if (qtyNum == null) return { ...ing, qty: ing.qty };
      return { ...ing, qtyScaled: qtyNum * scaleFactor };
    });
  }, [recipe.ingredients, scaleFactor]);

  const steps = recipe.steps || [];
  const totalTime = recipe.cook_time_min || 0;
  const perStepTime = steps.length ? Math.max(1, Math.round(totalTime / steps.length)) : totalTime;

  function downloadPdf({ onlyStep = false } = {}) {
    const element = pdfRef.current;
    if (!element) return;

    if (onlyStep) {
      const clone = element.cloneNode(true);
      const fullSection = clone.querySelector('.full-recipe');
      if (fullSection) fullSection.style.display = 'none';
      const stepOnly = clone.querySelector('.step-only');
      if (stepOnly) stepOnly.style.display = 'block';
      const wrapper = document.createElement('div');
      wrapper.appendChild(clone);
      const optSmall = {
        margin: 12,
        filename: `${recipe.title.replace(/\s+/g,'_')}_step_${stepIndex+1}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'pt', format: 'a4', orientation: 'portrait' }
      };
      html2pdf().set(optSmall).from(wrapper).save();
      return;
    }

    const opt = {
      margin:       12,
      filename:     `${recipe.title.replace(/\s+/g,'_')}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'pt', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
  }

  function nextStep() {
    setStepIndex(i => Math.min(steps.length - 1, i + 1));
  }
  function prevStep() {
    setStepIndex(i => Math.max(0, i - 1));
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{margin:0}}>{recipe.title}</h2>
            <div style={{fontSize:13,color:'#6b7280',marginTop:4}}>
              {recipe.cuisine} • {recipe.difficulty} • {recipe.cook_time_min} min
            </div>
          </div>

          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',fontSize:13}}>
              <div style={{fontWeight:800}}>{recipe.calories} kcal</div>
              <div style={{color:'#6b7280'}}>{recipe.protein_g} g protein</div>
            </div>

            <button className="btn-outline" onClick={() => downloadPdf({ onlyStep: false })}>Export full PDF</button>
            <button className="btn-outline" onClick={() => downloadPdf({ onlyStep: true })}>Export step PDF</button>
            <button className="btn-ghost" onClick={onClose}>Close</button>
          </div>
        </div>

        <div className="modal-body">
          <div>
            <div ref={pdfRef} style={{padding:10}}>

              <style>{`
                .pdf-card { font-family: Inter, Arial, sans-serif; color: #0b1220; }
                .pdf-header { border-bottom: 1px solid #eef2f6; padding-bottom:8px; margin-bottom:10px; }
                .pdf-title { font-size:20px; font-weight:800; margin:0 0 6px 0; }
                .pdf-meta { color:#6b7280; font-size:12px; margin-bottom:12px; }
                .pdf-section { margin-bottom:14px; }
                .pdf-ingredients td { padding:6px 8px; vertical-align:top; }
                .pdf-ingredients th { text-align:left; padding:6px 8px; font-weight:700; font-size:13px; }
                .pdf-steps ol { padding-left:18px; }
                .badge-print { display:inline-block; padding:6px 8px; margin-right:6px; border-radius:6px; background:#fff6f6; color:#d6362a; font-weight:700; font-size:12px; }
                @media print {
                  body { -webkit-print-color-adjust: exact; }
                }
              `}</style>

              <div className="full-recipe pdf-card">
                <div className="pdf-header">
                  <div className="pdf-title">{recipe.title}</div>
                  <div className="pdf-meta">
                    {recipe.cuisine} • {recipe.difficulty} • {recipe.cook_time_min} min • Servings: {servings}
                  </div>
                </div>

                <div className="pdf-section">
                  <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
                    <div className="badge-print">{recipe.calories} kcal</div>
                    <div className="badge-print">{recipe.protein_g} g protein</div>
                    {(recipe.diet||[]).map(d => <div key={d} className="badge-print">{d}</div>)}
                  </div>
                </div>

                <div className="pdf-section">
                  <h4 style={{margin:'6px 0'}}>Ingredients</h4>
                  <table className="pdf-ingredients" style={{width:'100%', borderCollapse:'collapse'}}>
                    <thead>
                      <tr>
                        <th style={{width:'24%'}}>Quantity</th>
                        <th style={{width:'76%'}}>Ingredient</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scaledIngredients.map((ing, idx) => {
                        const numeric = ing.qtyScaled != null;
                        return (
                          <tr key={idx}>
                            <td style={{padding:'6px 8px', color:'#273246'}}>{numeric ? formatQty(ing.qtyScaled) + ' ' + (ing.unit || '') : (ing.qty || '')}</td>
                            <td style={{padding:'6px 8px'}}>{ing.name}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="pdf-section">
                  <h4 style={{margin:'6px 0'}}>Preparation & Steps</h4>
                  <div className="pdf-steps">
                    <ol>
                      {steps.map((s, i) => (
                        <li key={i} style={{marginBottom:8, lineHeight:1.45}}>
                          <div style={{fontWeight:700, marginBottom:4}}>Step {i+1} — approx {perStepTime} min</div>
                          <div>{s}</div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>

              <div className="step-only pdf-card" style={{display:'none'}}>
                <div style={{marginBottom:8}}>
                  <div style={{fontSize:18,fontWeight:800}}>{recipe.title} — Step {stepIndex+1}</div>
                  <div style={{color:'#6b7280',fontSize:12,marginTop:4}}>{recipe.cuisine} • {recipe.difficulty} • {perStepTime} min</div>
                </div>

                <div style={{marginBottom:8}}>
                  <h4 style={{margin:'6px 0'}}>Step instruction</h4>
                  <div style={{fontSize:14,lineHeight:1.5}}>{steps[stepIndex]}</div>
                </div>

                <div style={{marginTop:12}}>
                  <h4 style={{margin:'6px 0'}}>Ingredients (scaled for {servings} serv.)</h4>
                  <ul>
                    {scaledIngredients.map((ing, idx) => (
                      <li key={idx}>
                        {ing.qtyScaled != null ? `${formatQty(ing.qtyScaled)} ${ing.unit || ''}` : (ing.qty || '')} — {ing.name}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

            </div>
          </div>

          <aside>
            <div style={{background:'#f8fafc',padding:12,borderRadius:10}}>
              <p className="meta"><strong>Quick info</strong></p>
              <p>Servings: <strong>{servings}</strong></p>
              <p>Prep/Cook time: <strong>{recipe.cook_time_min} min</strong></p>
              <p style={{marginTop:10}} className="meta"><strong>Nutrition</strong></p>
              <p>Calories: <strong>{recipe.calories} kcal</strong></p>
              <p>Protein: <strong>{recipe.protein_g} g</strong></p>

              <div style={{marginTop:12,display:'flex',gap:8}}>
                <button className="btn primary" style={{flex:1}} onClick={() => downloadPdf({ onlyStep: false })}>Download full PDF</button>
                <button className="btn-outline" style={{flex:1}} onClick={() => downloadPdf({ onlyStep: true })}>Download current step</button>
              </div>

              <div style={{marginTop:14}}>
                <div style={{display:'flex',gap:8,alignItems:'center',justifyContent:'space-between'}}>
                  <div style={{fontWeight:700}}>Step-by-step</div>
                  <div style={{fontSize:12,color:'#64748b'}}>{stepIndex + 1} / {steps.length}</div>
                </div>

                <div style={{marginTop:8}}>
                  <div style={{background:'#fff',padding:12,borderRadius:8}}>
                    <div style={{fontWeight:800, marginBottom:8}}>Step {stepIndex + 1}</div>
                    <div style={{color:'#374151',lineHeight:1.5}}>{steps[stepIndex]}</div>
                    <div style={{marginTop:8,color:'#64748b'}}>Estimated: {perStepTime} min</div>
                  </div>

                  <div style={{display:'flex',gap:8,marginTop:10}}>
                    <button className="btn-outline" onClick={prevStep} disabled={stepIndex === 0}>Prev</button>
                    <button className="btn-outline" onClick={nextStep} disabled={stepIndex >= steps.length - 1}>Next</button>
                    <button className="btn-outline" onClick={() => setStepIndex(0)}>Restart</button>
                    <button className="btn-outline" onClick={() => { setStepMode(m => !m); }} style={{marginLeft:'auto'}}>
                      {stepMode ? 'Exit Step Mode' : 'Start Step Mode'}
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
