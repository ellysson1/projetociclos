// ── Aba Desempenho: estatisticas de questoes + progresso edital ────────────

async function renderizarDesempenho() {
    // Blocos concluidos no ciclo atual
    const blocosConcluidos = blocosAtivos.filter(b => b.concluido).length;
    document.getElementById('desempenhoBlocosConcluidos').textContent = blocosConcluidos;

    // Carregar historico de questoes do Supabase
    const questoes = await carregarQuestoesHistorico();

    let totalFeitas = 0;
    let totalCorretas = 0;
    const porMateria = {};

    questoes.forEach(q => {
        totalFeitas += q.questoes_feitas;
        totalCorretas += q.questoes_corretas;

        if (!porMateria[q.materia]) {
            porMateria[q.materia] = { feitas: 0, corretas: 0 };
        }
        porMateria[q.materia].feitas += q.questoes_feitas;
        porMateria[q.materia].corretas += q.questoes_corretas;
    });

    document.getElementById('desempenhoTotalQuestoes').textContent = totalFeitas;
    document.getElementById('desempenhoTotalCorretas').textContent = totalCorretas;
    document.getElementById('desempenhoPercentual').textContent =
        totalFeitas > 0 ? Math.round((totalCorretas / totalFeitas) * 100) + '%' : '0%';

    // Desempenho por materia
    const container = document.getElementById('desempenhoPorMateria');
    const entries = Object.entries(porMateria).sort((a, b) => b[1].feitas - a[1].feitas);

    if (entries.length === 0) {
        container.innerHTML = '<p style="color:var(--nc-gelo-tenue);">Nenhuma questão registrada ainda. Complete blocos e registre questões para ver seu desempenho.</p>';
    } else {
        let html = '';
        entries.forEach(([materia, dados]) => {
            const pct = dados.feitas > 0 ? Math.round((dados.corretas / dados.feitas) * 100) : 0;
            html += `
                <div class="desempenho-materia">
                    <div class="desempenho-materia__header">
                        <span class="desempenho-materia__nome">${escapeHtml(materia)}</span>
                        <span class="desempenho-materia__stats">${dados.corretas}/${dados.feitas} (${pct}%)</span>
                    </div>
                    <div class="desempenho-barra-container">
                        <div class="desempenho-barra" style="width:${pct}%;"></div>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    }

    // Ajuste automatico por desempenho
    renderizarDesempenhoAjuste(porMateria);

    // Progresso no edital
    renderizarDesempenhoEdital();

    // Tempo da semana e histórico de ciclos (tabela estudos)
    const estudos = await carregarEstudosHistorico();
    renderizarDesempenhoSemana(estudos);
    renderizarHistoricoCiclos(estudos);
}

async function carregarEstudosHistorico() {
    if (!supabaseConfigurado()) return [];
    const user = await getUsuarioLogado();
    if (!user) return [];
    const { data, error } = await supabaseClient
        .from('estudos')
        .select('ciclo, legenda, materia, minutos, minutos_estimado, questoes_feitas, questoes_corretas, concluido_em')
        .eq('user_id', user.id)
        .order('concluido_em', { ascending: false })
        .limit(2000);
    if (error) {
        console.error('Erro ao carregar histórico de estudo:', error);
        return [];
    }
    return data || [];
}

// Segunda-feira 00:00 (horário local) da semana de `agora`. Função pura.
function _inicioDaSemana(agora) {
    const d = new Date(agora);
    const dia = (d.getDay() + 6) % 7; // segunda = 0
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - dia);
    return d;
}

// Minutos estudados na semana corrente e quantos vieram do cronômetro.
// Função pura.
function _resumoSemana(estudos, agora) {
    const inicio = _inicioDaSemana(agora).getTime();
    let minutos = 0, minutosReais = 0, blocos = 0;
    (estudos || []).forEach(e => {
        const t = Date.parse(e.concluido_em);
        if (!Number.isFinite(t) || t < inicio || t > agora.getTime()) return;
        blocos++;
        const m = Number(e.minutos) || 0;
        minutos += m;
        if (!e.minutos_estimado) minutosReais += m;
    });
    return { minutos, minutosReais, blocos };
}

// Agrupa o histórico por ciclo (mais recente primeiro). Registros anteriores
// ao histórico (ciclo nulo) ficam num grupo próprio, por último. Função pura.
function _agruparEstudosPorCiclo(estudos) {
    const grupos = {};
    (estudos || []).forEach(e => {
        const chave = Number.isFinite(e.ciclo) ? e.ciclo : 'legado';
        if (!grupos[chave]) grupos[chave] = { ciclo: chave, blocos: 0, minutos: 0, feitas: 0, corretas: 0, de: null, ate: null };
        const g = grupos[chave];
        g.blocos++;
        g.minutos += Number(e.minutos) || 0;
        g.feitas += Number(e.questoes_feitas) || 0;
        g.corretas += Number(e.questoes_corretas) || 0;
        if (!g.de || e.concluido_em < g.de) g.de = e.concluido_em;
        if (!g.ate || e.concluido_em > g.ate) g.ate = e.concluido_em;
    });
    return Object.values(grupos).sort((a, b) => {
        if (a.ciclo === 'legado') return 1;
        if (b.ciclo === 'legado') return -1;
        return b.ciclo - a.ciclo;
    });
}

function _formatarHoras(minutos) {
    const h = Math.floor(minutos / 60);
    const m = Math.round(minutos % 60);
    if (h === 0) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
}

function renderizarDesempenhoSemana(estudos) {
    const valor = document.getElementById('desempenhoHorasSemana');
    if (!valor) return;
    const r = _resumoSemana(estudos, new Date());
    const planejadoH = parseFloat(document.getElementById('horasSemanais')?.value) || 0;
    valor.textContent = planejadoH
        ? `${_formatarHoras(r.minutos)} de ${planejadoH} h`
        : _formatarHoras(r.minutos);
    const pct = planejadoH ? Math.min(100, Math.round((r.minutos / (planejadoH * 60)) * 100)) : 0;
    document.getElementById('desempenhoBarraSemana').style.width = pct + '%';
    const det = document.getElementById('desempenhoSemanaDetalhe');
    if (r.blocos === 0) {
        det.textContent = 'Nenhum bloco concluído desde segunda-feira.';
    } else {
        const estimados = r.minutos - r.minutosReais;
        det.textContent = `${r.blocos} bloco(s) concluído(s)` +
            (estimados > 0 ? ` · ${_formatarHoras(estimados)} estimados pela duração do bloco (sem cronômetro)` : '');
    }
}

function renderizarHistoricoCiclos(estudos) {
    const alvo = document.getElementById('desempenhoHistoricoCiclos');
    if (!alvo) return;
    const grupos = _agruparEstudosPorCiclo(estudos);
    if (grupos.length === 0) {
        alvo.innerHTML = '<p style="color:var(--nc-gelo-tenue);">Os blocos que você concluir aparecem aqui, ciclo a ciclo.</p>';
        return;
    }
    const data = iso => iso ? new Date(iso).toLocaleDateString('pt-BR') : '';
    alvo.innerHTML = grupos.map(g => {
        const titulo = g.ciclo === 'legado' ? 'Antes do histórico' : `Ciclo ${g.ciclo}`;
        const pct = g.feitas > 0 ? ` · ${Math.round((g.corretas / g.feitas) * 100)}% de acerto em ${g.feitas} questões` : '';
        const tempo = g.minutos > 0 ? ` · ${_formatarHoras(g.minutos)}` : '';
        return `
            <div class="desempenho-materia">
                <div class="desempenho-materia__header">
                    <span class="desempenho-materia__nome">${titulo}</span>
                    <span class="desempenho-materia__stats">${data(g.de)}${g.ate && data(g.ate) !== data(g.de) ? ' a ' + data(g.ate) : ''}</span>
                </div>
                <div style="font-size:13px; color:var(--nc-gelo-fraco);">${g.blocos} bloco(s)${tempo}${pct}</div>
            </div>`;
    }).join('');
}

async function carregarQuestoesHistorico() {
    if (!supabaseConfigurado()) return [];
    const user = await getUsuarioLogado();
    if (!user) return [];

    const { data, error } = await supabaseClient
        .from('questoes')
        .select('materia, questoes_feitas, questoes_corretas')
        .eq('user_id', user.id);

    if (error) {
        console.error('Erro ao carregar questões:', error);
        return [];
    }
    return data || [];
}

function renderizarDesempenhoAjuste(porMateriaHistorico) {
    const wrapper = document.getElementById('desempenhoAjuste');
    const conteudo = document.getElementById('desempenhoAjusteConteudo');
    if (!wrapper || !conteudo) return;

    const fatores = typeof calcularFatoresDesempenho === 'function'
        ? calcularFatoresDesempenho() : {};

    if (Object.keys(fatores).length === 0) {
        wrapper.style.display = 'none';
        return;
    }

    wrapper.style.display = 'block';

    let totalFeitas = 0, totalCorretas = 0;
    Object.values(porMateriaHistorico).forEach(d => {
        totalFeitas += d.feitas;
        totalCorretas += d.corretas;
    });
    const mediaGlobal = totalFeitas > 0 ? Math.round((totalCorretas / totalFeitas) * 100) : 0;

    const entries = Object.entries(fatores).sort((a, b) => b[1] - a[1]);

    let html = `<p style="font-size:13px; color:var(--nc-gelo-tenue); margin-bottom:12px;">Média geral: <strong>${mediaGlobal}%</strong> de acerto (mínimo 5 questões por matéria para ativar)</p>`;

    entries.forEach(([legenda, fator]) => {
        // O histórico é indexado pelo NOME da matéria; os fatores, pela legenda.
        const nomeMateria = (typeof materiasSelecionadas !== 'undefined' ? materiasSelecionadas : [])
            .find(m => m.legenda === legenda)?.nome;
        const dados = porMateriaHistorico[nomeMateria] || porMateriaHistorico[legenda];
        const pctAcerto = dados && dados.feitas > 0 ? Math.round((dados.corretas / dados.feitas) * 100) : 0;
        const pctAjuste = Math.round((fator - 1) * 100);
        const sinal = pctAjuste >= 0 ? '+' : '';
        const cor = pctAjuste > 0 ? 'var(--nc-alerta)' : pctAjuste < 0 ? 'var(--success-color)' : 'var(--nc-gelo-fraco)';
        const icone = pctAjuste > 0 ? '&#9650;' : pctAjuste < 0 ? '&#9660;' : '&#9679;';
        const descricao = pctAjuste > 0
            ? 'Abaixo da media — ganha mais blocos'
            : pctAjuste < 0
                ? 'Acima da media — ganha menos blocos'
                : 'Na media';

        const nome = materiasSelecionadas.find(m => m.legenda === legenda)?.nome || legenda;

        html += `
            <div class="desempenho-materia">
                <div class="desempenho-materia__header">
                    <span class="desempenho-materia__nome">${nome}</span>
                    <span style="font-size:14px; font-weight:bold; color:${cor};">${icone} ${sinal}${pctAjuste}%</span>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--nc-gelo-tenue);">
                    <span>Acerto: ${pctAcerto}%</span>
                    <span>${descricao}</span>
                </div>
            </div>
        `;
    });

    conteudo.innerHTML = html;
}

function renderizarDesempenhoEdital() {
    const wrapper = document.getElementById('desempenhoEdital');
    const conteudo = document.getElementById('desempenhoEditalConteudo');

    if (!planoAdotado?.edital || planoAdotado.edital.length === 0) {
        if (wrapper) wrapper.style.display = 'none';
        return;
    }

    if (wrapper) wrapper.style.display = 'block';

    let totalItens = 0;
    let itensConcluidos = 0;
    const porMateria = [];

    planoAdotado.edital.forEach(materiaObj => {
        let mTotal = 0;
        let mConcluidos = 0;

        (materiaObj.topicos || []).forEach(topicoObj => {
            const subtopicos = topicoObj.subtopicos || [];
            if (subtopicos.length > 0) {
                subtopicos.forEach(sub => {
                    const chave = gerarChaveEdital(materiaObj.materia, topicoObj.nome, nomeSubtopico(sub));
                    const prog = editalProgresso[chave];
                    totalItens++;
                    mTotal++;
                    if (itemEstudado(prog?.status)) { itensConcluidos++; mConcluidos++; }
                });
            } else {
                const chave = gerarChaveEdital(materiaObj.materia, topicoObj.nome, null);
                const prog = editalProgresso[chave];
                totalItens++;
                mTotal++;
                if (itemEstudado(prog?.status)) { itensConcluidos++; mConcluidos++; }
            }
        });

        porMateria.push({
            materia: materiaObj.materia,
            total: mTotal,
            concluidos: mConcluidos,
            pct: mTotal > 0 ? Math.round((mConcluidos / mTotal) * 100) : 0
        });
    });

    const pctGeral = totalItens > 0 ? Math.round((itensConcluidos / totalItens) * 100) : 0;

    let html = `
        <div style="margin-bottom:16px; padding:14px; border:1px solid var(--border-color); border-radius:8px; background:var(--nc-info-fundo);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <strong>${planoAdotado.nome || 'Edital'}</strong>
                <span style="font-size:13px; color:var(--nc-gelo-fraco);">${itensConcluidos}/${totalItens} concluídos (${pctGeral}%)</span>
            </div>
            <div class="desempenho-barra-container">
                <div class="desempenho-barra desempenho-barra--edital" style="width:${pctGeral}%;"></div>
            </div>
        </div>
    `;

    porMateria.forEach(m => {
        html += `
            <div class="desempenho-materia">
                <div class="desempenho-materia__header">
                    <span class="desempenho-materia__nome">${m.materia}</span>
                    <span class="desempenho-materia__stats">${m.concluidos}/${m.total} (${m.pct}%)</span>
                </div>
                <div class="desempenho-barra-container">
                    <div class="desempenho-barra desempenho-barra--edital" style="width:${m.pct}%;"></div>
                </div>
            </div>
        `;
    });

    conteudo.innerHTML = html;
}
