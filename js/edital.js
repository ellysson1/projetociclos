// ── Fase 5: Aba Edital - Acompanhamento do Conteúdo Programático ────────────

let editalProgresso = {}; // { "materia|topico|subtopico": { status, questoes_feitas, questoes_corretas } }

// ── Carregar / Salvar progresso do edital no Supabase ───────────────────────

async function carregarEditalProgresso() {
    if (!supabaseConfigurado() || !planoAdotado?.id) return;
    const user = await getUsuarioLogado();
    if (!user) return;

    const { data, error } = await supabaseClient
        .from('edital_progresso')
        .select('*')
        .eq('user_id', user.id)
        .eq('plano_id', planoAdotado.id);

    if (error) {
        console.error('Erro ao carregar progresso do edital:', error);
        return;
    }

    // Progresso é localizado primeiro pelo id estável do item (sobrevive a
    // renomeações no edital) e só depois pelos nomes gravados na linha.
    const porId = _indiceItensEditalPorId();

    const linhas = data || [];
    const herdadas = await _herdarProgressoDeOutrosPlanos(user, linhas, porId);
    linhas.push(...herdadas);

    editalProgresso = {};
    linhas.forEach(row => {
        const atual = row.item_id ? porId[row.item_id] : null;
        const key = atual
            ? gerarChaveEdital(atual.materia, atual.topico, atual.subtopico)
            : gerarChaveEdital(row.materia, row.topico, row.subtopico);
        const novo = {
            status: row.status || 'pendente',
            questoes_feitas: row.questoes_feitas || 0,
            questoes_corretas: row.questoes_corretas || 0,
            // Ciclos da revisão: persistidos desde a fase 9 (antes só em memória)
            ciclo_visto: row.ciclo_visto || null,
            ultimo_ciclo_revisado: row.ultimo_ciclo_revisado || null
        };
        // Duas linhas para o mesmo item (nome antigo + nome novo): fica a mais avançada.
        const existente = editalProgresso[key];
        if (existente) {
            const rank = typeof RANK_STATUS_EDITAL !== 'undefined'
                ? RANK_STATUS_EDITAL
                : { pendente: 0, em_andamento: 1, visto: 2, concluido: 3 };
            if ((rank[existente.status] || 0) > (rank[novo.status] || 0)) novo.status = existente.status;
            novo.questoes_feitas = Math.max(novo.questoes_feitas, existente.questoes_feitas);
            novo.questoes_corretas = Math.max(novo.questoes_corretas, existente.questoes_corretas);
            novo.ciclo_visto = _menorCiclo(novo.ciclo_visto, existente.ciclo_visto);
            novo.ultimo_ciclo_revisado = Math.max(novo.ultimo_ciclo_revisado || 0, existente.ultimo_ciclo_revisado || 0) || null;
        }
        editalProgresso[key] = novo;
    });
}

function _menorCiclo(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    return Math.min(a, b);
}

// Escolhe, entre linhas de OUTROS planos, as que correspondem a itens deste
// edital (mesmo item_id — planos duplicados compartilham ids) e que ainda
// não têm linha no plano atual. Por item fica o status mais avançado e a
// maior contagem de questões. O casamento é por id, nunca por nome.
// Função pura; devolve as linhas já com os nomes atuais do item.
function _selecionarProgressoHerdavel(linhasOutrosPlanos, linhasAtuais, porId) {
    const rank = typeof RANK_STATUS_EDITAL !== 'undefined'
        ? RANK_STATUS_EDITAL
        : { pendente: 0, em_andamento: 1, visto: 2, concluido: 3 };
    const jaTem = new Set();
    (linhasAtuais || []).forEach(r => {
        if (r.item_id) jaTem.add(r.item_id);
        const viaNome = Object.keys(porId).find(id =>
            porId[id].materia === r.materia && porId[id].topico === r.topico &&
            (porId[id].subtopico || null) === (r.subtopico || null));
        if (viaNome) jaTem.add(viaNome);
    });

    const melhor = {};
    (linhasOutrosPlanos || []).forEach(r => {
        if (!r.item_id || !porId[r.item_id] || jaTem.has(r.item_id)) return;
        const atual = porId[r.item_id];
        const m = melhor[r.item_id] || {
            item_id: r.item_id,
            materia: atual.materia,
            topico: atual.topico,
            subtopico: atual.subtopico || null,
            status: 'pendente',
            questoes_feitas: 0,
            questoes_corretas: 0
        };
        if ((rank[r.status] || 0) > (rank[m.status] || 0)) m.status = r.status;
        m.questoes_feitas = Math.max(m.questoes_feitas, r.questoes_feitas || 0);
        m.questoes_corretas = Math.max(m.questoes_corretas, r.questoes_corretas || 0);
        melhor[r.item_id] = m;
    });

    return Object.values(melhor).filter(m => m.status !== 'pendente' || m.questoes_feitas > 0);
}

// Ao abrir um plano, traz o progresso que o aluno já tinha nos mesmos itens
// em outro plano (troca entre concursos parecidos). Nada é apagado do plano
// de origem.
async function _herdarProgressoDeOutrosPlanos(user, linhasAtuais, porId) {
    if (typeof _modoVisualizacaoAluno !== 'undefined' && _modoVisualizacaoAluno) return [];
    if (Object.keys(porId).length === 0) return [];

    const { data: outras, error } = await supabaseClient
        .from('edital_progresso')
        .select('item_id, status, questoes_feitas, questoes_corretas')
        .eq('user_id', user.id)
        .neq('plano_id', planoAdotado.id)
        .not('item_id', 'is', null);
    if (error || !outras || outras.length === 0) return [];

    const herdaveis = _selecionarProgressoHerdavel(outras, linhasAtuais, porId);
    if (herdaveis.length === 0) return [];

    const registros = herdaveis.map(h => ({
        ...h,
        user_id: user.id,
        plano_id: planoAdotado.id,
        updated_at: new Date().toISOString()
    }));
    const { error: errIns } = await supabaseClient
        .from('edital_progresso')
        .upsert(registros, { onConflict: 'user_id,plano_id,materia,topico,subtopico', ignoreDuplicates: true });
    if (errIns) {
        console.error('Erro ao herdar progresso de outro plano:', errIns);
        return [];
    }
    return registros;
}

// { item_id: { materia, topico, subtopico } } com os nomes ATUAIS do edital.
function _indiceItensEditalPorId() {
    const idx = {};
    (planoAdotado?.edital || []).forEach(materiaObj => {
        (materiaObj.topicos || []).forEach(topicoObj => {
            const subs = topicoObj.subtopicos || [];
            if (subs.length > 0) {
                subs.forEach(sub => {
                    if (sub && typeof sub === 'object' && sub.id) {
                        idx[sub.id] = { materia: materiaObj.materia, topico: topicoObj.nome, subtopico: sub.nome };
                    }
                });
            } else if (topicoObj.id) {
                idx[topicoObj.id] = { materia: materiaObj.materia, topico: topicoObj.nome, subtopico: null };
            }
        });
    });
    return idx;
}

// Id estável do item do edital a partir dos nomes atuais (null se não houver).
function _idItemEdital(materia, topico, subtopico) {
    const materiaObj = (planoAdotado?.edital || []).find(m => m.materia === materia);
    const topicoObj = (materiaObj?.topicos || []).find(t => t.nome === topico);
    if (!topicoObj) return null;
    if (!subtopico) return topicoObj.id || null;
    const sub = (topicoObj.subtopicos || []).find(x => x && typeof x === 'object' && x.nome === subtopico);
    return sub?.id || null;
}

async function salvarEditalProgressoItem(materia, topico, subtopico, dados, opts = {}) {
    if (_modoVisualizacaoAluno) return;
    if (!supabaseConfigurado() || !planoAdotado?.id) return;
    const user = await getUsuarioLogado();
    if (!user) return;

    const registro = {
        user_id: user.id,
        plano_id: planoAdotado.id,
        materia,
        topico,
        subtopico: subtopico || null,
        status: dados.status || 'pendente',
        questoes_feitas: dados.questoes_feitas || 0,
        questoes_corretas: dados.questoes_corretas || 0,
        ciclo_visto: dados.ciclo_visto || null,
        ultimo_ciclo_revisado: dados.ultimo_ciclo_revisado || null,
        updated_at: new Date().toISOString()
    };

    // Proteção multi-dispositivo: um dispositivo com estado antigo nunca
    // rebaixa o status nem reduz a contagem de questões já gravada.
    const itemId = _idItemEdital(materia, topico, subtopico);
    if (itemId) registro.item_id = itemId;

    // Linha existente: pelo id do item (pode estar gravada com o nome antigo)
    // e, na falta, pelos nomes.
    let atual = null;
    if (itemId) {
        const { data: porItem } = await supabaseClient
            .from('edital_progresso')
            .select('id, status, questoes_feitas, questoes_corretas, ciclo_visto, ultimo_ciclo_revisado')
            .eq('user_id', user.id)
            .eq('plano_id', planoAdotado.id)
            .eq('item_id', itemId)
            .limit(1);
        atual = porItem?.[0] || null;
    }
    if (!atual) {
        let query = supabaseClient
            .from('edital_progresso')
            .select('id, status, questoes_feitas, questoes_corretas, ciclo_visto, ultimo_ciclo_revisado')
            .eq('user_id', user.id)
            .eq('plano_id', planoAdotado.id)
            .eq('materia', materia)
            .eq('topico', topico);
        query = subtopico ? query.eq('subtopico', subtopico) : query.is('subtopico', null);
        const { data: porNome } = await query.limit(1);
        atual = porNome?.[0] || null;
    }

    if (atual) {
        const rank = typeof RANK_STATUS_EDITAL !== 'undefined'
            ? RANK_STATUS_EDITAL
            : { pendente: 0, em_andamento: 1, visto: 2, concluido: 3 };
        // A proteção contra rebaixamento vale para gravações automáticas
        // (outro dispositivo com estado antigo). Quando o próprio aluno
        // escolhe o status no edital, a escolha dele prevalece.
        if (!opts.explicito && (rank[atual.status] || 0) > (rank[registro.status] || 0)) registro.status = atual.status;
        registro.questoes_feitas = Math.max(registro.questoes_feitas, atual.questoes_feitas || 0);
        registro.questoes_corretas = Math.max(registro.questoes_corretas, atual.questoes_corretas || 0);
        registro.ciclo_visto = _menorCiclo(registro.ciclo_visto, atual.ciclo_visto);
        registro.ultimo_ciclo_revisado = Math.max(registro.ultimo_ciclo_revisado || 0, atual.ultimo_ciclo_revisado || 0) || null;

        const chave = gerarChaveEdital(materia, topico, subtopico);
        if (editalProgresso[chave]) {
            editalProgresso[chave].ciclo_visto = registro.ciclo_visto;
            editalProgresso[chave].ultimo_ciclo_revisado = registro.ultimo_ciclo_revisado;
            editalProgresso[chave].status = registro.status;
            editalProgresso[chave].questoes_feitas = registro.questoes_feitas;
            editalProgresso[chave].questoes_corretas = registro.questoes_corretas;
        }
    }

    // Atualiza a linha existente pelo id (regrava os nomes atuais, caso o
    // item tenha sido renomeado); só insere quando não há linha.
    const { error } = atual?.id
        ? await supabaseClient.from('edital_progresso').update(registro).eq('id', atual.id)
        : await supabaseClient.from('edital_progresso').upsert(registro, {
            onConflict: 'user_id,plano_id,materia,topico,subtopico'
        });

    if (error) {
        console.error('Erro ao salvar progresso do edital:', error);
        _avisarFalhaSalvarEdital();
    }
}

// Falha ao gravar progresso não pode ser silenciosa: o aluno acha que salvou.
let _avisoFalhaEditalEm = 0;
function _avisarFalhaSalvarEdital() {
    if (Date.now() - _avisoFalhaEditalEm < 60000) return;
    _avisoFalhaEditalEm = Date.now();
    alert('Não foi possível salvar seu progresso no edital. Verifique sua conexão; o item pode voltar ao estado anterior ao recarregar a página.');
}

// Para o aluno existe um único estado final: "estudado". No banco ele é
// gravado como 'visto'; linhas antigas marcadas 'concluido' contam igual.
function itemEstudado(status) {
    return status === 'visto' || status === 'concluido';
}

function _statusCasaFiltro(status, filtro) {
    if (filtro === 'visto' || filtro === 'concluido') return itemEstudado(status);
    return status === filtro;
}

function rotuloStatusEdital(status) {
    if (itemEstudado(status)) return 'Estudado';
    if (status === 'em_andamento') return 'Em andamento';
    return 'Pendente';
}

function gerarChaveEdital(materia, topico, subtopico) {
    return [materia, topico, subtopico || ''].join('|');
}

function nomeExibicaoEdital(item) {
    if (!item) return '';
    if (typeof item === 'string') return item;
    return item.curso_nome || item.nome || '';
}

// ── Lookup de matéria por ID estável (T2) ──────────────────────────────────

function _encontrarMateriaEditalPorId(materiaBloco) {
    if (!planoAdotado?.edital || !materiasSelecionadas) return null;
    const matSel = materiasSelecionadas.find(m => m.nome === materiaBloco || m.legenda === materiaBloco);
    if (!matSel?.materia_edital_id) return null;
    return planoAdotado.edital.find(e => e.id === matSel.materia_edital_id) || null;
}

function _encontrarMateriaEditalFuzzy(materiaBloco) {
    if (!planoAdotado?.edital) return null;
    const materiaBlNorm = normalizarTexto(materiaBloco);
    let melhorMateria = null, melhorSim = 0;
    for (const materiaObj of planoAdotado.edital) {
        const sim = calcularSimilaridade(materiaBlNorm, normalizarTexto(materiaObj.materia));
        if (sim > melhorSim) { melhorSim = sim; melhorMateria = materiaObj; }
    }
    return (melhorMateria && melhorSim >= 0.4) ? melhorMateria : null;
}

// ── Renderizar aba Edital (árvore accordion) ────────────────────────────────

// O edital de um plano atribuído pertence ao professor: o aluno não reordena,
// não retifica e não mexe nos vínculos (a próxima sincronização do plano
// sobrescreveria a mudança local de qualquer forma).
function editalEditavelPeloAluno() {
    return !planoAdotado?.atribuicaoEm;
}

function _atualizarControlesEdicaoEdital() {
    const editavel = editalEditavelPeloAluno();
    ['btnGerenciarVinculos', 'btnRetificacaoEdital'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = editavel ? '' : 'none';
    });
}

function renderizarEdital() {
    const arvore = document.getElementById('editalArvore');
    const vazio = document.getElementById('editalVazio');
    const resumo = document.getElementById('editalResumo');
    if (!arvore) return;

    const edital = planoAdotado?.edital;
    if (!edital || edital.length === 0) {
        arvore.innerHTML = '';
        if (vazio) vazio.style.display = 'block';
        if (resumo) resumo.style.display = 'none';
        return;
    }

    if (vazio) vazio.style.display = 'none';
    if (resumo) resumo.style.display = 'block';

    document.getElementById('editalPlanoNome').textContent = planoAdotado.nome || 'Edital';

    const filtroStatus = document.getElementById('editalFiltroStatus')?.value || 'todos';
    const busca = (document.getElementById('editalBusca')?.value || '').toLowerCase().trim();

    // Calcular progresso geral
    let totalItens = 0;
    let itensConcluidos = 0;

    arvore.innerHTML = '';

    edital.forEach((materiaObj, materiaIdx) => {
        const materiaDiv = document.createElement('div');
        materiaDiv.className = 'edital-materia';

        let materiaItens = 0;
        let materiaConcluidos = 0;
        let topicosHTML = '';
        let temItemVisivel = false;

        const topicosOrdenados = [...(materiaObj.topicos || [])].sort((a, b) => (a.ordem || 999) - (b.ordem || 999));

        topicosOrdenados.forEach((topicoObj, topicoIdx) => {
            const subtopicos = topicoObj.subtopicos || [];
            const temSubtopicos = subtopicos.length > 0;

            if (temSubtopicos) {
                let subtopicosHTML = '';
                let topicoVisivel = false;

                subtopicos.forEach(sub => {
                    const nomeSub = nomeSubtopico(sub);
                    const chave = gerarChaveEdital(materiaObj.materia, topicoObj.nome, nomeSub);
                    const prog = editalProgresso[chave] || { status: 'pendente', questoes_feitas: 0, questoes_corretas: 0 };
                    totalItens++;
                    materiaItens++;
                    if (itemEstudado(prog.status)) { itensConcluidos++; materiaConcluidos++; }

                    const displayNome = nomeExibicaoEdital(sub);
                    if (filtroStatus !== 'todos' && !_statusCasaFiltro(prog.status, filtroStatus)) return;
                    if (busca && !displayNome.toLowerCase().includes(busca) && !nomeSub.toLowerCase().includes(busca) && !topicoObj.nome.toLowerCase().includes(busca)) return;

                    topicoVisivel = true;
                    temItemVisivel = true;
                    subtopicosHTML += criarItemEdital(materiaObj.materia, topicoObj.nome, nomeSub, prog, undefined, undefined, typeof sub === 'object' ? sub : null);
                });

                if (topicoVisivel || (!busca && filtroStatus === 'todos')) {
                    const topicoProgresso = calcularProgressoTopico(materiaObj.materia, topicoObj.nome, subtopicos);
                    topicosHTML += `
                        <div class="edital-topico" draggable="true" data-materia-idx="${materiaIdx}" data-topico-idx="${topicoIdx}">
                            <div class="edital-topico__header" onclick="toggleEditalTopico(this)">
                                <span class="edital-topico__drag" style="cursor:grab; color:var(--nc-gelo-tenue); margin-right:4px; font-size:14px;" title="Arrastar para reordenar">&#9776;</span>
                                <span class="edital-topico__arrow">&#9654;</span>
                                <span class="edital-topico__nome">${escapeHtml(nomeExibicaoEdital(topicoObj))}${topicoObj.curso_nome && topicoObj.curso_nome !== topicoObj.nome ? `<span class="edital-topico__oficial" title="Nome oficial no edital">Edital: ${escapeHtml(topicoObj.nome)}</span>` : ''}</span>
                                <span class="edital-topico__progresso">${topicoProgresso.concluidos}/${topicoProgresso.total}</span>
                                <div class="edital-barra-container edital-barra-container--sm">
                                    <div class="edital-barra" style="width:${topicoProgresso.pct}%;"></div>
                                </div>
                            </div>
                            <div class="edital-topico__subtopicos" style="display:none;">
                                ${subtopicosHTML}
                            </div>
                        </div>
                    `;
                }
            } else {
                // Tópico sem subtópicos — é o item em si
                const chave = gerarChaveEdital(materiaObj.materia, topicoObj.nome, null);
                const prog = editalProgresso[chave] || { status: 'pendente', questoes_feitas: 0, questoes_corretas: 0 };
                totalItens++;
                materiaItens++;
                if (itemEstudado(prog.status)) { itensConcluidos++; materiaConcluidos++; }

                const displayNomeTopic = nomeExibicaoEdital(topicoObj);
                if (filtroStatus !== 'todos' && !_statusCasaFiltro(prog.status, filtroStatus)) return;
                if (busca && !displayNomeTopic.toLowerCase().includes(busca) && !topicoObj.nome.toLowerCase().includes(busca)) return;

                temItemVisivel = true;
                topicosHTML += criarItemEdital(materiaObj.materia, topicoObj.nome, null, prog, topicoIdx, materiaIdx, topicoObj);
            }
        });

        if (!temItemVisivel && (busca || filtroStatus !== 'todos')) return;

        const materiaPct = materiaItens > 0 ? Math.round((materiaConcluidos / materiaItens) * 100) : 0;

        materiaDiv.innerHTML = `
            <div class="edital-materia__header" onclick="toggleEditalMateria(this)">
                <span class="edital-materia__arrow">&#9654;</span>
                <strong class="edital-materia__nome">${escapeHtml(materiaObj.materia)}</strong>
                <span class="edital-materia__progresso">${materiaConcluidos}/${materiaItens} (${materiaPct}%)</span>
                <div class="edital-barra-container">
                    <div class="edital-barra" style="width:${materiaPct}%;"></div>
                </div>
            </div>
            <div class="edital-materia__conteudo" style="display:none;">
                ${topicosHTML}
            </div>
        `;
        arvore.appendChild(materiaDiv);
    });

    // Atualizar progresso geral
    const pctGeral = totalItens > 0 ? Math.round((itensConcluidos / totalItens) * 100) : 0;
    document.getElementById('editalProgressoGeral').textContent = `${itensConcluidos}/${totalItens} concluídos (${pctGeral}%)`;
    document.getElementById('editalBarraGeral').style.width = pctGeral + '%';

    // Drag and drop para reordenar tópicos (só no edital do próprio aluno)
    _atualizarControlesEdicaoEdital();
    if (editalEditavelPeloAluno()) {
        inicializarDragDropEdital(arvore);
    } else {
        arvore.querySelectorAll('[draggable="true"]').forEach(el => el.removeAttribute('draggable'));
        arvore.querySelectorAll('.edital-topico__drag, [title="Arrastar para reordenar"]').forEach(el => el.remove());
    }
    inicializarControlesItensEdital(arvore);

    // Atualizar sugestões nos cards de blocos (edital agora confirmado carregado)
    if (typeof atualizarSugestoesBlocos === 'function') atualizarSugestoesBlocos();
}

function inicializarDragDropEdital(container) {
    const draggables = container.querySelectorAll('[draggable="true"]');

    draggables.forEach(el => {
        el.addEventListener('dragstart', function(e) {
            e.stopPropagation();
            this.classList.add('edital-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', JSON.stringify({
                materiaIdx: parseInt(this.dataset.materiaIdx),
                topicoIdx: parseInt(this.dataset.topicoIdx)
            }));
        });

        el.addEventListener('dragend', function() {
            this.classList.remove('edital-dragging');
            container.querySelectorAll('.edital-drag-over').forEach(o => o.classList.remove('edital-drag-over'));
        });

        el.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            this.classList.add('edital-drag-over');
        });

        el.addEventListener('dragleave', function() {
            this.classList.remove('edital-drag-over');
        });

        el.addEventListener('drop', function(e) {
            e.preventDefault();
            e.stopPropagation();
            this.classList.remove('edital-drag-over');

            const source = JSON.parse(e.dataTransfer.getData('text/plain'));
            const targetMateriaIdx = parseInt(this.dataset.materiaIdx);
            const targetTopicoIdx = parseInt(this.dataset.topicoIdx);

            if (source.materiaIdx !== targetMateriaIdx) return;
            if (source.topicoIdx === targetTopicoIdx) return;

            const edital = planoAdotado?.edital;
            if (!edital) return;

            const topicos = edital[source.materiaIdx].topicos;
            const [moved] = topicos.splice(source.topicoIdx, 1);
            topicos.splice(targetTopicoIdx, 0, moved);

            // Update ordem values to reflect new positions
            topicos.forEach((t, i) => { t.ordem = i + 1; });

            salvarEstado();
            renderizarEdital();
        });
    });
}

function criarItemEdital(materia, topico, subtopico, prog, topicoIdx, materiaIdx, itemObj) {
    const nomeOficial = subtopico || topico;
    const cursoNome = itemObj?.curso_nome || null;
    const tecAssunto = itemObj?.tec_assunto || null;
    const label = cursoNome || nomeOficial;
    const statusClass = `edital-status--${prog.status}`;

    let questoesInfo = '';
    if (prog.questoes_feitas > 0) {
        const pct = Math.round((prog.questoes_corretas / prog.questoes_feitas) * 100);
        questoesInfo = `<span class="edital-item__questoes">${prog.questoes_corretas}/${prog.questoes_feitas} questões (${pct}%)</span>`;
    }

    let secundario = '';
    if (cursoNome && cursoNome !== nomeOficial) {
        secundario = `<span class="edital-item__nome-oficial" title="Nome oficial no edital">Edital: ${escapeHtml(nomeOficial)}</span>`;
    }

    // Botão TEC: sem onclick inline — o nome do assunto vai no dataset e o
    // listener é ligado em inicializarDragDropEdital. Nomes com aspas
    // quebravam o JS gerado (e abriam vetor de injeção).
    let tecBtn = '';
    if (tecAssunto) {
        tecBtn = `<button class="edital-item__tec-copy" data-tec="${escapeHtml(tecAssunto)}" title="Copiar nome do TEC para buscar questões">TEC: ${escapeHtml(tecAssunto)}</button>`;
    }

    const dataAttrs = `data-materia="${escapeHtml(materia)}" data-topico="${escapeHtml(topico)}" data-subtopico="${escapeHtml(subtopico || '')}"`;
    const dragAttrs = !subtopico && topicoIdx !== undefined
        ? `draggable="true" data-materia-idx="${materiaIdx}" data-topico-idx="${topicoIdx}"`
        : '';
    const dragHandle = !subtopico && topicoIdx !== undefined
        ? '<span style="cursor:grab; color:var(--nc-gelo-tenue); margin-right:6px; font-size:14px;" title="Arrastar para reordenar">&#9776;</span>'
        : '';

    return `
        <div class="edital-item ${statusClass}" ${dataAttrs} ${dragAttrs}>
            ${dragHandle}
            <div class="edital-item__info">
                <span class="edital-item__label">${escapeHtml(label)}</span>
                ${secundario}
                ${tecBtn}
                ${questoesInfo}
            </div>
            <div class="edital-item__actions">
                <select class="edital-item__select">
                    <option value="pendente" ${prog.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                    <option value="em_andamento" ${prog.status === 'em_andamento' ? 'selected' : ''}>Em andamento</option>
                    <option value="visto" ${itemEstudado(prog.status) ? 'selected' : ''}>Estudado</option>
                </select>
            </div>
        </div>
    `;
}

// Liga os controles dos itens do edital lendo os data-* do próprio elemento.
// Substitui os handlers inline (que quebravam com aspas nos nomes).
function inicializarControlesItensEdital(container) {
    container.querySelectorAll('.edital-item__select').forEach(sel => {
        sel.addEventListener('change', function () {
            const item = this.closest('.edital-item');
            if (!item) return;
            alterarStatusEdital(this, item.dataset.materia, item.dataset.topico, item.dataset.subtopico || '');
        });
    });

    container.querySelectorAll('.edital-item__tec-copy').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const tec = this.dataset.tec || '';
            navigator.clipboard.writeText(tec);
            const original = this.textContent;
            this.textContent = 'Copiado!';
            setTimeout(() => { this.textContent = original; }, 1500);
        });
    });
}

function calcularProgressoTopico(materia, topico, subtopicos) {
    let total = subtopicos.length;
    let concluidos = 0;
    subtopicos.forEach(sub => {
        const chave = gerarChaveEdital(materia, topico, nomeSubtopico(sub));
        const prog = editalProgresso[chave];
        if (prog && itemEstudado(prog.status)) concluidos++;
    });
    return {
        total,
        concluidos,
        pct: total > 0 ? Math.round((concluidos / total) * 100) : 0
    };
}

// ── Interações: accordion toggle, alterar status ────────────────────────────

function toggleEditalMateria(header) {
    const conteudo = header.nextElementSibling;
    const arrow = header.querySelector('.edital-materia__arrow');
    const aberto = conteudo.style.display !== 'none';
    conteudo.style.display = aberto ? 'none' : 'block';
    arrow.style.transform = aberto ? '' : 'rotate(90deg)';
}

function toggleEditalTopico(header) {
    const conteudo = header.nextElementSibling;
    const arrow = header.querySelector('.edital-topico__arrow');
    const aberto = conteudo.style.display !== 'none';
    conteudo.style.display = aberto ? 'none' : 'block';
    arrow.style.transform = aberto ? '' : 'rotate(90deg)';
}

async function alterarStatusEdital(select, materia, topico, subtopico) {
    const novoStatus = select.value;
    const chave = gerarChaveEdital(materia, topico, subtopico || null);

    if (!editalProgresso[chave]) {
        editalProgresso[chave] = { status: 'pendente', questoes_feitas: 0, questoes_corretas: 0 };
    }
    editalProgresso[chave].status = novoStatus;
    if ((novoStatus === 'visto' || novoStatus === 'em_andamento') && !editalProgresso[chave].ciclo_visto) {
        editalProgresso[chave].ciclo_visto = typeof cicloNumero !== 'undefined' ? cicloNumero : 1;
    }
    if (novoStatus === 'visto' || novoStatus === 'em_andamento') {
        editalProgresso[chave].ultimo_ciclo_revisado = typeof cicloNumero !== 'undefined' ? cicloNumero : 1;
    }

    // Atualizar visual do item
    const item = select.closest('.edital-item');
    if (item) {
        item.className = `edital-item edital-status--${novoStatus}`;
    }

    await salvarEditalProgressoItem(materia, topico, subtopico || null, editalProgresso[chave], { explicito: true });
    renderizarEdital();
}

// ── Match automático: assunto → tópico do edital ────────────────────────────

// Todos os matches exatos (nome oficial OU nome da aula no curso) dentro da
// matéria do bloco. Uma mesma aula do curso pode cobrir vários tópicos/
// subtópicos do edital (curso_nome repetido) — todos devem ser retornados
// para que a conclusão marque cada um, não apenas o primeiro encontrado.
function _matchesExatosEdital(materiaBloco, assunto) {
    const materiaObj = _encontrarMateriaEditalPorId(materiaBloco) || _encontrarMateriaEditalFuzzy(materiaBloco);
    if (!materiaObj) return [];
    const matches = [];
    for (const topicoObj of (materiaObj.topicos || [])) {
        const subtopicos = topicoObj.subtopicos || [];
        if (subtopicos.length > 0) {
            for (const sub of subtopicos) {
                const nomeSub = nomeSubtopico(sub);
                const cursoSub = (typeof sub === 'object' && sub) ? sub.curso_nome : null;
                if (nomeSub === assunto || cursoSub === assunto) {
                    matches.push({ materia: materiaObj.materia, topico: topicoObj.nome, subtopico: nomeSub });
                }
            }
        } else if (topicoObj.nome === assunto || topicoObj.curso_nome === assunto) {
            matches.push({ materia: materiaObj.materia, topico: topicoObj.nome, subtopico: null });
        }
    }
    return matches;
}

function atualizarProgressoEdital(materia, assunto, questoes, statusDesejado) {
    if (!planoAdotado?.edital || !assunto) return;

    const edital = planoAdotado.edital;
    const exatos = _matchesExatosEdital(materia, assunto);
    const matches = exatos.length > 0 ? exatos : [encontrarMatchEdital(materia, assunto, edital)].filter(Boolean);
    if (matches.length === 0) return;

    matches.forEach((match, idx) => {
        const chave = gerarChaveEdital(match.materia, match.topico, match.subtopico);
        if (!editalProgresso[chave]) {
            editalProgresso[chave] = { status: 'pendente', questoes_feitas: 0, questoes_corretas: 0 };
        }

        const atual = editalProgresso[chave].status;
        const novoStatus = statusDesejado || 'visto';
        // Never downgrade from 'concluido' (manual only), and 'visto' > 'em_andamento'
        if (atual !== 'concluido' && !(atual === 'visto' && novoStatus === 'em_andamento')) {
            editalProgresso[chave].status = novoStatus;
        }
        if (!editalProgresso[chave].ciclo_visto) {
            editalProgresso[chave].ciclo_visto = typeof cicloNumero !== 'undefined' ? cicloNumero : 1;
        }
        editalProgresso[chave].ultimo_ciclo_revisado = typeof cicloNumero !== 'undefined' ? cicloNumero : 1;
        // Questões contam uma única vez (no primeiro item) para não multiplicar
        // a contagem de acertos quando a mesma aula cobre vários itens.
        if (idx === 0 && questoes && questoes.feitas > 0) {
            editalProgresso[chave].questoes_feitas += questoes.feitas;
            editalProgresso[chave].questoes_corretas += questoes.corretas;
        }

        if (typeof registrarEvento === 'function') {
            registrarEvento('topico_status', {
                materia: match.materia,
                topico: match.topico,
                subtopico: match.subtopico || null,
                status: editalProgresso[chave].status,
                questoes: (idx === 0 ? questoes : null) || null
            });
        }

        salvarEditalProgressoItem(match.materia, match.topico, match.subtopico, editalProgresso[chave]);
    });

    if (typeof renderizarEdital === 'function') renderizarEdital();
    if (typeof renderizarRevisao === 'function') renderizarRevisao();
}

function encontrarMatchEdital(materiaBloco, assunto, edital) {
    const assuntoNorm = normalizarTexto(assunto);
    let melhorMatch = null;
    let melhorScore = 0;

    const materiaById = _encontrarMateriaEditalPorId(materiaBloco);
    const materiasParaBuscar = materiaById ? [materiaById] : edital;

    materiasParaBuscar.forEach(materiaObj => {
        if (!materiaById) {
            const materiaNorm = normalizarTexto(materiaObj.materia);
            const mesmaMateria = materiaNorm.includes(normalizarTexto(materiaBloco)) ||
                                 normalizarTexto(materiaBloco).includes(materiaNorm);
            if (!mesmaMateria) return;
        }

        (materiaObj.topicos || []).forEach(topicoObj => {
            const subtopicos = topicoObj.subtopicos || [];

            if (subtopicos.length > 0) {
                subtopicos.forEach(sub => {
                    const nomeSub = nomeSubtopico(sub);
                    const scoreNome = calcularSimilaridade(assuntoNorm, normalizarTexto(nomeSub));
                    const scoreCurso = (typeof sub === 'object' && sub.curso_nome)
                        ? calcularSimilaridade(assuntoNorm, normalizarTexto(sub.curso_nome))
                        : 0;
                    const score = Math.max(scoreNome, scoreCurso);
                    if (score > melhorScore && score >= 0.4) {
                        melhorScore = score;
                        melhorMatch = { materia: materiaObj.materia, topico: topicoObj.nome, subtopico: nomeSub };
                    }
                });
            }

            const scoreTopicNome = calcularSimilaridade(assuntoNorm, normalizarTexto(topicoObj.nome));
            const scoreTopicCurso = topicoObj.curso_nome
                ? calcularSimilaridade(assuntoNorm, normalizarTexto(topicoObj.curso_nome))
                : 0;
            const scoreTopic = Math.max(scoreTopicNome, scoreTopicCurso);
            if (scoreTopic > melhorScore && scoreTopic >= 0.4) {
                melhorScore = scoreTopic;
                melhorMatch = { materia: materiaObj.materia, topico: topicoObj.nome, subtopico: null };
            }
        });
    });

    return melhorMatch;
}

function normalizarTexto(texto) {
    return (texto || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, '')
        .trim();
}

function calcularSimilaridade(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;

    // Verificar se um contém o outro
    if (a.includes(b) || b.includes(a)) return 0.9;

    // Palavras em comum
    const palavrasA = a.split(/\s+/).filter(p => p.length > 2);
    const palavrasB = b.split(/\s+/).filter(p => p.length > 2);
    if (palavrasA.length === 0 || palavrasB.length === 0) return 0;

    let comuns = 0;
    palavrasA.forEach(pa => {
        if (palavrasB.some(pb => pb.includes(pa) || pa.includes(pb))) comuns++;
    });

    return comuns / Math.max(palavrasA.length, palavrasB.length);
}

// ── Validação: verificar correspondência matérias ↔ edital ─────────────────

function validarMateriasContraEdital(materias, edital) {
    if (!edital || edital.length === 0 || !materias || materias.length === 0) return [];

    const semCorrespondencia = [];
    const editalNomes = edital.map(e => normalizarTexto(e.materia));

    materias.forEach(m => {
        const nomeNorm = normalizarTexto(m.nome);
        let melhorScore = 0;
        let melhorNome = '';
        editalNomes.forEach((en, idx) => {
            const s = calcularSimilaridade(nomeNorm, en);
            if (s > melhorScore) {
                melhorScore = s;
                melhorNome = edital[idx].materia;
            }
        });
        if (melhorScore < 0.4) {
            semCorrespondencia.push({ materia: m.nome, legenda: m.legenda, melhorCandidata: melhorNome, score: melhorScore });
        }
    });

    return semCorrespondencia;
}

// ── Autocomplete: preencher datalist com tópicos do edital ──────────────────

function preencherDatalistEdital(materiaBloco) {
    const datalist = document.getElementById('datalistTopicosEdital');
    if (!datalist) return;
    datalist.innerHTML = '';

    if (!planoAdotado?.edital) return;

    const materiaObj = _encontrarMateriaEditalPorId(materiaBloco) || _encontrarMateriaEditalFuzzy(materiaBloco);
    if (!materiaObj) return;

    (materiaObj.topicos || []).forEach(topicoObj => {
        const subtopicos = topicoObj.subtopicos || [];
        if (subtopicos.length > 0) {
            subtopicos.forEach(sub => {
                const nomeSub = nomeSubtopico(sub);
                const displayName = nomeExibicaoEdital(sub);
                const chave = gerarChaveEdital(materiaObj.materia, topicoObj.nome, nomeSub);
                const prog = editalProgresso[chave];
                const jaConcluido = prog && itemEstudado(prog.status);
                const opt = document.createElement('option');
                opt.value = displayName;
                opt.label = jaConcluido ? `${displayName} (estudado)` : displayName;
                datalist.appendChild(opt);
            });
        } else {
            const displayName = nomeExibicaoEdital(topicoObj);
            const chave = gerarChaveEdital(materiaObj.materia, topicoObj.nome, null);
            const prog = editalProgresso[chave];
            const jaConcluido = prog && itemEstudado(prog.status);
            const opt = document.createElement('option');
            opt.value = displayName;
            opt.label = jaConcluido ? `${displayName} (estudado)` : displayName;
            datalist.appendChild(opt);
        }
    });
}

// ── Visibilidade da aba Edital ──────────────────────────────────────────────

// Sugestão detalhada do próximo item a estudar: retorna a correlação completa
// aula do curso ↔ tópico do edital ↔ assunto TEC, para exibição ao aluno.
// `exibicao` prioriza o nome da aula no curso (é o que o aluno vê na
// plataforma dele); o nome oficial do edital fica como referência.
// Somente leitura — nunca altera status de edital_progresso.
function obterSugestaoDetalhada(materiaBloco) {
    if (!planoAdotado?.edital) return null;

    const melhorMateria = _encontrarMateriaEditalPorId(materiaBloco) || _encontrarMateriaEditalFuzzy(materiaBloco);
    if (!melhorMateria) return null;

    const cicloAtual = typeof cicloNumero !== 'undefined' ? cicloNumero : 1;
    const matSel = (typeof materiasSelecionadas !== 'undefined' ? materiasSelecionadas : [])
        .find(m => m.nome === materiaBloco || m.legenda === materiaBloco);
    const modoMateria = typeof modosMateria !== 'undefined' ? (modosMateria[matSel?.legenda] || null) : null;

    const montar = (topicoObj, sub, origem) => {
        // Para tópico sem subtópicos, o mapeamento (curso/TEC) vive no próprio tópico
        const itemObj = sub !== null ? (typeof sub === 'object' ? sub : null) : topicoObj;
        const nomeOficial = sub !== null ? nomeSubtopico(sub) : topicoObj.nome;
        const cursoNome = itemObj?.curso_nome || null;
        return {
            exibicao: cursoNome || nomeOficial,
            nomeOficial,
            cursoNome,
            tecAssunto: itemObj?.tec_assunto || null,
            materiaEdital: melhorMateria.materia,
            topicoOficial: topicoObj.nome,
            revisao: origem !== 'pendente',
            origem // 'pendente' | 'revisao_modo' | 'revisao_ciclo'
        };
    };

    const localizarPorNomeOficial = (nome, origem) => {
        for (const topicoObj of (melhorMateria.topicos || [])) {
            const subtopicos = topicoObj.subtopicos || [];
            if (subtopicos.length > 0) {
                for (const sub of subtopicos) {
                    if (nomeSubtopico(sub) === nome) return montar(topicoObj, sub, origem);
                }
            } else if (topicoObj.nome === nome) {
                return montar(topicoObj, null, origem);
            }
        }
        return null;
    };

    // If in review mode, prioritize items pending revision (2+ cycles since last review)
    if (modoMateria === 'revisao') {
        const pendente = _encontrarItemRevisaoPendente(melhorMateria, cicloAtual);
        if (pendente) {
            const d = localizarPorNomeOficial(pendente, 'revisao_modo');
            if (d) return d;
        }
    }

    const topicos = [...(melhorMateria.topicos || [])].sort((a, b) => (a.ordem || 999) - (b.ordem || 999));

    // First pass: unseen items
    for (const topicoObj of topicos) {
        const subtopicos = topicoObj.subtopicos || [];
        if (subtopicos.length > 0) {
            for (const sub of subtopicos) {
                const nomeSub = nomeSubtopico(sub);
                const chave = gerarChaveEdital(melhorMateria.materia, topicoObj.nome, nomeSub);
                const prog = editalProgresso[chave];
                if (!prog || prog.status === 'pendente') return montar(topicoObj, sub, 'pendente');
            }
        } else {
            const chave = gerarChaveEdital(melhorMateria.materia, topicoObj.nome, null);
            const prog = editalProgresso[chave];
            if (!prog || prog.status === 'pendente') return montar(topicoObj, null, 'pendente');
        }
    }

    // Second pass: if all items seen, suggest one needing revision
    const pendente = _encontrarItemRevisaoPendente(melhorMateria, cicloAtual);
    if (pendente) {
        const d = localizarPorNomeOficial(pendente, 'revisao_ciclo');
        if (d) return d;
    }

    return null;
}

function obterAssuntoSugerido(materiaBloco) {
    const d = obterSugestaoDetalhada(materiaBloco);
    if (!d) return null;
    return (d.origem === 'revisao_ciclo' ? '⟳ ' : '') + d.exibicao;
}

function _encontrarItemRevisaoPendente(materiaObj, cicloAtual) {
    let melhor = null;
    let maiorDistancia = 0;

    (materiaObj.topicos || []).forEach(topicoObj => {
        const subtopicos = topicoObj.subtopicos || [];
        const itens = subtopicos.length > 0
            ? subtopicos.map(s => ({ nome: nomeSubtopico(s), topico: topicoObj.nome }))
            : [{ nome: topicoObj.nome, topico: topicoObj.nome, semSub: true }];

        itens.forEach(item => {
            const chave = gerarChaveEdital(materiaObj.materia, item.topico, item.semSub ? '' : item.nome);
            const prog = editalProgresso[chave];
            if (!prog || (prog.status !== 'visto' && prog.status !== 'concluido')) return;
            const dist = cicloAtual - (prog.ultimo_ciclo_revisado || prog.ciclo_visto || cicloAtual);
            if (dist >= 2 && dist > maiorDistancia) {
                maiorDistancia = dist;
                melhor = item.nome;
            }
        });
    });

    return melhor;
}

function atualizarVisibilidadeEdital() {
    const tabEdital = document.querySelector('.tab[data-tab="edital"]');
    if (!tabEdital) return;

    const temEdital = planoAdotado?.edital && planoAdotado.edital.length > 0;
    tabEdital.style.display = temEdital ? 'inline-block' : 'none';

    if (typeof atualizarVisibilidadeRevisao === 'function') {
        atualizarVisibilidadeRevisao();
    }
}

// ── Editor de Edital (professor) ────────────────────────────────────────────

let editalEditando = []; // Array de { materia, topicos: [{ nome, subtopicos: [] }] }

function renderizarEditorEdital(edital) {
    editalEditando = JSON.parse(JSON.stringify(edital || []));
    atualizarEditorEditalUI();
}

function atualizarEditorEditalUI() {
    const container = document.getElementById('editalEditorContainer');
    if (!container) return;

    if (editalEditando.length === 0) {
        container.innerHTML = '<p style="color:var(--nc-gelo-tenue); font-size:13px;">Nenhuma matéria no edital. Clique em "+ Adicionar Matéria" ou importe via Excel/CSV.</p>';
        return;
    }

    let html = '';
    editalEditando.forEach((materiaObj, mIdx) => {
        html += `
            <div class="edital-editor-materia" style="border:1px solid var(--border-color); border-radius:8px; padding:12px; margin-bottom:12px; background:var(--nc-superficie-alta);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <input type="text" value="${materiaObj.materia || ''}" placeholder="Nome da Matéria"
                        onchange="editalEditando[${mIdx}].materia = this.value.trim()"
                        style="font-weight:bold; font-size:14px; border:1px solid var(--border-color); border-radius:4px; padding:6px 10px; flex:1; margin-right:8px;">
                    <button onclick="removerMateriaEdital(${mIdx})" style="background:var(--nc-alerta-fundo); padding:4px 10px; font-size:12px;">&times;</button>
                </div>
                <div style="margin-left:16px;">
                    ${renderizarTopicosEditor(materiaObj.topicos || [], mIdx)}
                    <button onclick="adicionarTopicoEdital(${mIdx})" style="font-size:12px; padding:4px 12px; background:var(--nc-sucesso); margin-top:6px;">+ Tópico</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function renderizarTopicosEditor(topicos, mIdx) {
    let html = '';
    topicos.forEach((topico, tIdx) => {
        html += `
            <div style="margin-bottom:8px; padding:8px; background:var(--nc-superficie); border:1px solid var(--nc-borda); border-radius:4px;">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                    <input type="text" value="${topico.nome || ''}" placeholder="Nome no edital"
                        onchange="editalEditando[${mIdx}].topicos[${tIdx}].nome = this.value.trim()"
                        style="font-size:13px; border:1px solid var(--border-color); border-radius:4px; padding:4px 8px; flex:1;">
                    <button onclick="removerTopicoEdital(${mIdx}, ${tIdx})" style="background:var(--nc-alerta-fundo); padding:2px 8px; font-size:11px;">&times;</button>
                </div>
                <div style="display:flex; gap:6px; margin-bottom:4px;">
                    <input type="text" value="${topico.curso_nome || ''}" placeholder="Nome no curso (opcional)"
                        onchange="editalEditando[${mIdx}].topicos[${tIdx}].curso_nome = this.value.trim() || null"
                        style="font-size:12px; border:1px solid var(--nc-info-borda); border-radius:4px; padding:3px 8px; flex:1; color:var(--nc-info);">
                    <input type="text" value="${topico.tec_assunto || ''}" placeholder="Assunto no TEC (opcional)"
                        onchange="editalEditando[${mIdx}].topicos[${tIdx}].tec_assunto = this.value.trim() || null"
                        style="font-size:12px; border:1px solid var(--nc-sucesso-borda); border-radius:4px; padding:3px 8px; flex:1; color:var(--nc-sucesso);">
                </div>
                <div style="margin-left:20px;">
                    ${renderizarSubtopicosEditor(topico.subtopicos || [], mIdx, tIdx)}
                    <button onclick="adicionarSubtopicoEdital(${mIdx}, ${tIdx})" style="font-size:11px; padding:2px 10px; background:var(--nc-superficie-alta); margin-top:4px;">+ Subtópico</button>
                </div>
            </div>
        `;
    });
    return html;
}

function renderizarSubtopicosEditor(subtopicos, mIdx, tIdx) {
    let html = '';
    subtopicos.forEach((sub, sIdx) => {
        const nomeSub = typeof nomeSubtopico === 'function' ? nomeSubtopico(sub) : (typeof sub === 'string' ? sub : sub?.nome || '');
        const cursoSub = (typeof sub === 'object' && sub?.curso_nome) ? sub.curso_nome : '';
        const tecSub = (typeof sub === 'object' && sub?.tec_assunto) ? sub.tec_assunto : '';
        html += `
            <div style="margin-bottom:4px; padding:3px 0;">
                <div style="display:flex; align-items:center; gap:4px; margin-bottom:2px;">
                    <span style="color:var(--nc-gelo-tenue); font-size:11px;">&#8226;</span>
                    <input type="text" value="${nomeSub}" placeholder="Subtopico (edital)"
                        onchange="_atualizarSubtopicoEditor(${mIdx}, ${tIdx}, ${sIdx}, 'nome', this.value)"
                        style="font-size:12px; border:1px solid var(--nc-borda); border-radius:3px; padding:3px 6px; flex:1;">
                    <button onclick="removerSubtopicoEdital(${mIdx}, ${tIdx}, ${sIdx})" style="background:var(--nc-alerta-fundo); padding:1px 6px; font-size:10px;">&times;</button>
                </div>
                <div style="display:flex; gap:4px; margin-left:16px;">
                    <input type="text" value="${cursoSub}" placeholder="Curso (opcional)"
                        onchange="_atualizarSubtopicoEditor(${mIdx}, ${tIdx}, ${sIdx}, 'curso_nome', this.value)"
                        style="font-size:11px; border:1px solid var(--nc-info-borda); border-radius:3px; padding:2px 6px; flex:1; color:var(--nc-info);">
                    <input type="text" value="${tecSub}" placeholder="TEC (opcional)"
                        onchange="_atualizarSubtopicoEditor(${mIdx}, ${tIdx}, ${sIdx}, 'tec_assunto', this.value)"
                        style="font-size:11px; border:1px solid var(--nc-sucesso-borda); border-radius:3px; padding:2px 6px; flex:1; color:var(--nc-sucesso);">
                </div>
            </div>
        `;
    });
    return html;
}

function adicionarMateriaEdital() {
    editalEditando.push({ materia: '', topicos: [] });
    atualizarEditorEditalUI();
}

function removerMateriaEdital(mIdx) {
    editalEditando.splice(mIdx, 1);
    atualizarEditorEditalUI();
}

function adicionarTopicoEdital(mIdx) {
    if (!editalEditando[mIdx].topicos) editalEditando[mIdx].topicos = [];
    editalEditando[mIdx].topicos.push({ nome: '', subtopicos: [] });
    atualizarEditorEditalUI();
}

function removerTopicoEdital(mIdx, tIdx) {
    editalEditando[mIdx].topicos.splice(tIdx, 1);
    atualizarEditorEditalUI();
}

function _atualizarSubtopicoEditor(mIdx, tIdx, sIdx, campo, valor) {
    let sub = editalEditando[mIdx].topicos[tIdx].subtopicos[sIdx];
    if (typeof sub === 'string') {
        sub = { nome: sub };
        editalEditando[mIdx].topicos[tIdx].subtopicos[sIdx] = sub;
    }
    if (campo === 'nome') sub.nome = valor.trim();
    else sub[campo] = valor.trim() || null;
}

function adicionarSubtopicoEdital(mIdx, tIdx) {
    if (!editalEditando[mIdx].topicos[tIdx].subtopicos) editalEditando[mIdx].topicos[tIdx].subtopicos = [];
    editalEditando[mIdx].topicos[tIdx].subtopicos.push({ nome: '', curso_nome: null, tec_assunto: null });
    atualizarEditorEditalUI();
}

function removerSubtopicoEdital(mIdx, tIdx, sIdx) {
    editalEditando[mIdx].topicos[tIdx].subtopicos.splice(sIdx, 1);
    atualizarEditorEditalUI();
}

function coletarEditalDoEditor() {
    // Preserva os ids estáveis (matéria/tópico/subtópico) atribuídos por
    // garantirIdsEdital. Sem isso, cada salvamento gera novos UUIDs e quebra
    // os vínculos materia_edital_id que os alunos já reconciliaram.
    return editalEditando
        .filter(m => m.materia && m.materia.trim())
        .map(m => {
            const materiaObj = {
                materia: m.materia.trim(),
                topicos: (m.topicos || [])
                    .filter(t => t.nome && t.nome.trim())
                    .map((t, idx) => {
                        const topicoObj = {
                            nome: t.nome.trim(),
                            curso_nome: t.curso_nome || null,
                            tec_assunto: t.tec_assunto || null,
                            subtopicos: (t.subtopicos || [])
                                .filter(s => (typeof s === 'object' ? s?.nome : s) && (typeof s === 'object' ? s.nome.trim() : s.trim()))
                                .map(s => {
                                    if (typeof s === 'string') return s.trim();
                                    const obj = { nome: s.nome.trim() };
                                    if (s.id) obj.id = s.id;
                                    if (s.curso_nome) obj.curso_nome = s.curso_nome;
                                    if (s.tec_assunto) obj.tec_assunto = s.tec_assunto;
                                    // Manter como objeto se tiver id (vínculo com progresso) ou mapeamento.
                                    return (obj.id || obj.curso_nome || obj.tec_assunto) ? obj : obj.nome;
                                }),
                            ordem: t.ordem || (idx + 1)
                        };
                        if (t.id) topicoObj.id = t.id;
                        return topicoObj;
                    })
            };
            if (m.id) materiaObj.id = m.id;
            return materiaObj;
        });
}

// ── Import/Export Edital Excel/CSV ──────────────────────────────────────────

function uploadEditalExcel() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv';
    input.style.display = 'none';
    input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        processarArquivoEdital(file);
        input.remove();
    });
    document.body.appendChild(input);
    input.click();
}

function processarArquivoEdital(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

            if (rows.length === 0) {
                alert('O arquivo está vazio.');
                return;
            }

            const editalImportado = converterLinhasParaEdital(rows);
            if (editalImportado.length === 0) {
                alert('Nenhum dado válido encontrado. Verifique se o arquivo possui colunas "Matéria", "Topico" e opcionalmente "Subtopico".');
                return;
            }

            mostrarPreviewEdital(editalImportado);
        } catch (err) {
            console.error('Erro ao processar arquivo de edital:', err);
            alert('Erro ao ler o arquivo.');
        }
    };
    reader.readAsArrayBuffer(file);
}

function converterLinhasParaEdital(rows) {
    const mapa = {};
    const ordemMapa = {};
    const cursoMapa = {};
    const tecMapa = {};

    rows.forEach(row => {
        // sheet_to_json devolve numeros como Number: sem String(), uma celula
        // numerica (ex.: topico "101") lançava TypeError e derrubava o import
        // inteiro com "Erro ao ler o arquivo".
        const _txt = v => String(v ?? '').trim();
        const materia = _txt(row['Materia'] || row['materia'] || row['MATERIA'] || row['Matéria'] || row['matéria']);
        const topico = _txt(row['Topico'] || row['topico'] || row['TOPICO'] || row['Tópico'] || row['tópico']);
        const subtopico = _txt(row['Subtopico'] || row['subtopico'] || row['SUBTOPICO'] || row['Subtópico'] || row['subtópico']);
        const ordem = parseInt(_txt(row['Ordem'] || row['ordem'] || row['ORDEM']), 10) || 999;
        const cursoNome = _txt(row['Curso_Nome'] || row['curso_nome'] || row['CURSO_NOME'] || row['Nome_Curso']);
        const tecAssunto = _txt(row['TEC_Assunto'] || row['tec_assunto'] || row['TEC_ASSUNTO'] || row['TEC']);

        if (!materia || !topico) return;

        if (!mapa[materia]) mapa[materia] = {};
        if (!mapa[materia][topico]) mapa[materia][topico] = [];
        if (!ordemMapa[materia]) ordemMapa[materia] = {};
        if (!ordemMapa[materia][topico]) ordemMapa[materia][topico] = ordem;
        if (ordem < ordemMapa[materia][topico]) ordemMapa[materia][topico] = ordem;

        if (!cursoMapa[materia]) cursoMapa[materia] = {};
        if (!tecMapa[materia]) tecMapa[materia] = {};

        if (subtopico) {
            const key = `${topico}|${subtopico}`;
            if (!mapa[materia][topico].some(s => (typeof s === 'object' ? s.nome : s) === subtopico)) {
                mapa[materia][topico].push(cursoNome || tecAssunto ? { nome: subtopico, curso_nome: cursoNome || null, tec_assunto: tecAssunto || null } : subtopico);
            }
        } else {
            if (cursoNome) cursoMapa[materia][topico] = cursoNome;
            if (tecAssunto) tecMapa[materia][topico] = tecAssunto;
        }
    });

    return Object.entries(mapa).map(([materia, topicos]) => ({
        materia,
        topicos: Object.entries(topicos)
            .map(([nome, subtopicos]) => ({
                nome,
                curso_nome: cursoMapa[materia]?.[nome] || null,
                tec_assunto: tecMapa[materia]?.[nome] || null,
                subtopicos,
                ordem: ordemMapa[materia]?.[nome] || 999
            }))
            .sort((a, b) => a.ordem - b.ordem)
    }));
}

function mostrarPreviewEdital(editalImportado) {
    let modal = document.getElementById('modalPreviewEdital');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modalPreviewEdital';
        modal.className = 'modal-overlay';
        document.body.appendChild(modal);
    }

    let totalTopicos = 0;
    let totalSubtopicos = 0;
    let previewHTML = '';

    editalImportado.forEach(m => {
        previewHTML += `<div style="margin-bottom:8px;"><strong>${m.materia}</strong>`;
        (m.topicos || []).forEach(t => {
            totalTopicos++;
            previewHTML += `<div style="margin-left:16px; font-size:13px;">&#8226; ${t.nome}`;
            (t.subtopicos || []).forEach(s => {
                totalSubtopicos++;
                previewHTML += `<div style="margin-left:32px; font-size:12px; color:var(--nc-gelo-fraco);">&#8226; ${s}</div>`;
            });
            previewHTML += `</div>`;
        });
        previewHTML += `</div>`;
    });

    modal.innerHTML = `
        <div class="modal-card" style="max-width:600px;">
            <h3>Confira o edital</h3>
            <p>${editalImportado.length} matéria(s), ${totalTopicos} tópico(s), ${totalSubtopicos} subtópico(s)</p>
            <div style="max-height:350px; overflow-y:auto; margin:12px 0; padding:8px; background:var(--nc-superficie-alta); border-radius:6px;">
                ${previewHTML}
            </div>
            <div class="modal-actions">
                <button id="btnConfirmarEditalImport" style="background:var(--nc-sucesso);">Confirmar</button>
                <button id="btnCancelarEditalImport" style="background:var(--nc-superficie-alta);">Cancelar</button>
            </div>
        </div>
    `;

    modal.classList.add('active');

    document.getElementById('btnConfirmarEditalImport').addEventListener('click', () => {
        modal.classList.remove('active');
        editalEditando = editalImportado;
        atualizarEditorEditalUI();
        alert('Edital importado com sucesso!');
    });

    document.getElementById('btnCancelarEditalImport').addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
}

function baixarModeloEdital() {
    const wb = XLSX.utils.book_new();
    const dados = [
        { Materia: 'CONTABILIDADE GERAL', Topico: 'Balanço Patrimonial', Subtopico: 'Ativo Circulante', Ordem: 1, Curso_Nome: 'Aula 02 - Ativo Circulante', TEC_Assunto: 'Ativo Circulante' },
        { Materia: 'CONTABILIDADE GERAL', Topico: 'Balanço Patrimonial', Subtopico: 'Passivo Circulante', Ordem: 1, Curso_Nome: 'Aula 03 - Passivo', TEC_Assunto: '' },
        { Materia: 'CONTABILIDADE GERAL', Topico: 'Balanço Patrimonial', Subtopico: 'Patrimônio Líquido', Ordem: 1, Curso_Nome: '', TEC_Assunto: '' },
        { Materia: 'CONTABILIDADE GERAL', Topico: 'DRE', Subtopico: 'Receitas', Ordem: 2, Curso_Nome: 'Aula 05 - DRE', TEC_Assunto: 'Demonstracao do Resultado' },
        { Materia: 'CONTABILIDADE GERAL', Topico: 'DRE', Subtopico: 'Despesas', Ordem: 2, Curso_Nome: '', TEC_Assunto: '' },
        { Materia: 'AFO', Topico: 'Orçamento Público', Subtopico: '', Ordem: 1, Curso_Nome: 'Aula 01 - Orcamento', TEC_Assunto: 'Orcamento público' },
        { Materia: 'AFO', Topico: 'Ciclo Orçamentário', Subtopico: 'PPA', Ordem: 2, Curso_Nome: 'Aula 02 - PPA', TEC_Assunto: 'Plano Plurianual' },
        { Materia: 'AFO', Topico: 'Ciclo Orçamentário', Subtopico: 'LDO', Ordem: 2, Curso_Nome: '', TEC_Assunto: '' },
        { Materia: 'AFO', Topico: 'Ciclo Orçamentário', Subtopico: 'LOA', Ordem: 2, Curso_Nome: '', TEC_Assunto: '' }
    ];
    const ws = XLSX.utils.json_to_sheet(dados);
    ws['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 10 }, { wch: 30 }, { wch: 25 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Edital');
    XLSX.writeFile(wb, 'modelo_edital.xlsx');
}

// ── Ciclo Progressivo: verificação de avanço de fase ─────────────────────────

function obterRegraFase(fase) {
    const regras = planoAdotado?.regras_evolucao || [];
    return regras.find(r => r.fase === fase) || null;
}

function calcularQuestoesFase(legendasSet) {
    let totalFeitas = 0;
    let totalCorretas = 0;

    if (!planoAdotado?.edital) return { feitas: 0, corretas: 0 };

    planoAdotado.edital.forEach(materiaObj => {
        const matchLegenda = [...legendasSet].some(leg => {
            const matSel = (planoAdotado.materias || []).find(m => m.legenda === leg);
            if (!matSel) return false;
            if (matSel.materia_edital_id) return matSel.materia_edital_id === materiaObj.id;
            return calcularSimilaridade(normalizarTexto(matSel.nome), normalizarTexto(materiaObj.materia)) >= 0.4;
        });
        if (!matchLegenda) return;

        (materiaObj.topicos || []).forEach(topico => {
            const subtopicos = topico.subtopicos || [];
            if (subtopicos.length > 0) {
                subtopicos.forEach(sub => {
                    const chave = gerarChaveEdital(materiaObj.materia, topico.nome, nomeSubtopico(sub));
                    const prog = editalProgresso[chave];
                    if (prog) {
                        totalFeitas += prog.questoes_feitas || 0;
                        totalCorretas += prog.questoes_corretas || 0;
                    }
                });
            } else {
                const chave = gerarChaveEdital(materiaObj.materia, topico.nome, '');
                const prog = editalProgresso[chave];
                if (prog) {
                    totalFeitas += prog.questoes_feitas || 0;
                    totalCorretas += prog.questoes_corretas || 0;
                }
            }
        });
    });

    return { feitas: totalFeitas, corretas: totalCorretas };
}

function verificarProgressoFase() {
    if (!planoAdotado?.materias || !planoAdotado.maxFase || planoAdotado.maxFase <= 1) return;
    if (faseAtual >= planoAdotado.maxFase) return;
    if (!planoAdotado.edital || planoAdotado.edital.length === 0) return;

    const legendasFaseAtual = new Set(
        planoAdotado.materias
            .filter(m => (m.fase || 1) <= faseAtual)
            .map(m => m.legenda)
    );

    const regra = obterRegraFase(faseAtual);
    const pctEditalMinimo = regra?.pct_edital ?? 60;

    const pctFase = calcularPercentualPorLegendasEdital(legendasFaseAtual);
    if (pctFase < pctEditalMinimo) return;

    if (regra?.questoes_minimas || regra?.pct_acerto_minimo) {
        const { feitas, corretas } = calcularQuestoesFase(legendasFaseAtual);
        if (regra.questoes_minimas && feitas < regra.questoes_minimas) return;
        if (regra.pct_acerto_minimo && feitas > 0) {
            const pctAcerto = Math.round((corretas / feitas) * 100);
            if (pctAcerto < regra.pct_acerto_minimo) return;
        }
    }

    // Advance to next phase
    faseAtual++;

    const novasMaterias = planoAdotado.materias.filter(m => (m.fase || 1) === faseAtual);
    if (novasMaterias.length === 0) return;

    // Add new materias to active lists
    coresUsadas = coresUsadas || [];
    novasMaterias.forEach(m => {
        if (!materiasList.some(ml => ml.legenda === m.legenda)) {
            materiasList.push({ nome: m.nome, legenda: m.legenda });
        }
        if (!materiasSelecionadas.some(ms => ms.legenda === m.legenda)) {
            materiasSelecionadas.push({ ...m, cor: gerarCorUnica() });
        }
    });

    // Add blocks for new materias to the active cycle
    if (blocosAtivos && blocosAtivos.length > 0) {
        const duracaoBloco = configuracoes.duracaoBloco || 60;
        const horasSemanais = parseInt(document.getElementById('horasSemanais')?.value) || 0;
        const totalBlocosAtual = blocosAtivos.length;

        novasMaterias.forEach(m => {
            const vp = (m.peso || 5) * 0.5 + (m.extensao || 5) * 0.25 + (m.dificuldade || 5) * 0.25;
            const totalPond = materiasSelecionadas.reduce((sum, ms) =>
                sum + ((ms.peso || 5) * 0.5 + (ms.extensao || 5) * 0.25 + (ms.dificuldade || 5) * 0.25), 0);
            let qtd = Math.max(1, Math.round((vp / totalPond) * totalBlocosAtual));

            for (let i = 0; i < qtd; i++) {
                blocosAtivos.push({
                    nome: m.nome,
                    legenda: m.legenda,
                    cor: materiasSelecionadas.find(ms => ms.legenda === m.legenda)?.cor || gerarCorUnica(),
                    concluido: false,
                    assunto: null,
                    questoes: null,
                    meioBloco: false
                });
            }
        });

        exibirCicloVisual(blocosAtivos);
    }

    inicializarSelecaoMaterias();

    const nomesMaterias = novasMaterias.map(m => m.nome).join(', ');
    const msg = `Parabéns! Você avançou para a Fase ${faseAtual}!\nNovas matérias incluídas: ${nomesMaterias}`;
    alert(msg);

    if (typeof notificarAvancoFase === 'function') {
        notificarAvancoFase(faseAtual, nomesMaterias);
    }

    if (typeof registrarEvento === 'function') {
        registrarEvento('fase_avancada', { fase: faseAtual, materias: nomesMaterias });
    }

    salvarEstado();
}

function calcularPercentualPorLegendasEdital(legendasSet) {
    if (!planoAdotado?.edital) return 0;

    let totalItens = 0;
    let itensConcluidos = 0;

    planoAdotado.edital.forEach(materiaObj => {
        const matchLegenda = [...legendasSet].some(leg => {
            const matSel = (planoAdotado.materias || []).find(m => m.legenda === leg);
            if (!matSel) return false;
            if (matSel.materia_edital_id) return matSel.materia_edital_id === materiaObj.id;
            return calcularSimilaridade(normalizarTexto(matSel.nome), normalizarTexto(materiaObj.materia)) >= 0.4;
        });
        if (!matchLegenda) return;

        (materiaObj.topicos || []).forEach(topico => {
            const subtopicos = topico.subtopicos || [];
            if (subtopicos.length > 0) {
                subtopicos.forEach(sub => {
                    totalItens++;
                    const chave = gerarChaveEdital(materiaObj.materia, topico.nome, nomeSubtopico(sub));
                    const st = editalProgresso[chave]?.status;
                    if (itemEstudado(st)) itensConcluidos++;
                });
            } else {
                totalItens++;
                const chave = gerarChaveEdital(materiaObj.materia, topico.nome, '');
                const st = editalProgresso[chave]?.status;
                if (itemEstudado(st)) itensConcluidos++;
            }
        });
    });

    return totalItens === 0 ? 100 : Math.round((itensConcluidos / totalItens) * 100);
}
