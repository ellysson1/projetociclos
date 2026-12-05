let blocoEmConclusao = null;
let cardEmConclusao = null;
let concluiuAssunto = false; // o aluno terminou o assunto? (senão: em andamento)

// Conclusão de bloco em um único modal: assunto, "terminei este assunto" e
// questões (opcionais). Antes eram quatro modais em sequência.
function inicializarModaisQuestoes() {
    document.getElementById('btnConfirmarAssunto').addEventListener('click', salvarConclusaoBloco);

    document.querySelectorAll('.btn-cancelar-conclusao').forEach(btn => {
        btn.addEventListener('click', cancelarConclusao);
    });
    // Clique no fundo: no modal de conclusão equivale a Cancelar; nos demais,
    // só fecha. O de reconciliação cuida do próprio fechamento.
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', function(e) {
            if (e.target !== this || this.id === 'modalReconciliacaoBloco') return;
            if (this.id === 'modalAssunto') cancelarConclusao();
            else fecharModal(this.id);
        });
    });
}

// Validação dos campos do modal. Função pura (testável): devolve o que salvar
// ou a mensagem de erro a mostrar no próprio modal.
function _validarConclusao(assunto, feitasTxt, corretasTxt) {
    const assuntoLimpo = (assunto || '').trim();
    if (!assuntoLimpo) return { erro: 'Escolha ou digite o assunto estudado.' };
    const feitasVazio = String(feitasTxt ?? '').trim() === '';
    const corretasVazio = String(corretasTxt ?? '').trim() === '';
    if (feitasVazio && corretasVazio) return { assunto: assuntoLimpo, questoes: null };
    const feitas = parseInt(feitasTxt, 10) || 0;
    const corretas = parseInt(corretasTxt, 10) || 0;
    if (feitas < 0 || corretas < 0) return { erro: 'Use apenas números positivos.' };
    if (feitas === 0 && corretas === 0) return { assunto: assuntoLimpo, questoes: null };
    if (feitas === 0) return { erro: 'Informe quantas questões você fez.' };
    if (corretas > feitas) return { erro: 'As questões certas não podem passar das feitas.' };
    return { assunto: assuntoLimpo, questoes: { feitas, corretas } };
}

function salvarConclusaoBloco() {
    if (blocoEmConclusao === null) return;
    const erroEl = document.getElementById('concluirBlocoErro');
    const r = _validarConclusao(
        document.getElementById('assuntoSelecionado').value,
        document.getElementById('inputQtdFeitas').value,
        document.getElementById('inputQtdCorretas').value
    );
    if (r.erro) {
        erroEl.textContent = r.erro;
        erroEl.style.display = 'block';
        return;
    }
    erroEl.style.display = 'none';
    blocosAtivos[blocoEmConclusao].assunto = r.assunto;
    concluiuAssunto = document.getElementById('chkTerminouAssunto').checked;
    fecharModal('modalAssunto');
    finalizarConclusao(r.questoes);
}

function cancelarConclusao() {
    fecharModal('modalAssunto');
    if (cardEmConclusao) {
        const checkbox = cardEmConclusao.querySelector('input[type="checkbox"]');
        if (checkbox) checkbox.checked = false;
    }
    blocoEmConclusao = null;
    cardEmConclusao = null;
    concluiuAssunto = false;
}

function iniciarFluxoConclusao(index, card) {
    const bloco = blocosAtivos[index];
    if (!bloco || bloco.concluido) return;
    blocoEmConclusao = index;
    cardEmConclusao = card || document.querySelector(`.bloco-card[data-index="${index}"]`);
    concluiuAssunto = false;

    document.getElementById('modalAssuntoMateria').textContent = bloco.nome;
    document.getElementById('assuntoSelecionado').value = bloco.assunto || '';
    document.getElementById('inputAssunto').value = '';
    document.getElementById('inputQtdFeitas').value = '';
    document.getElementById('inputQtdCorretas').value = '';
    document.getElementById('chkTerminouAssunto').checked = true;
    document.getElementById('concluirBlocoErro').style.display = 'none';

    const tempoEl = document.getElementById('modalAssuntoTempo');
    if (tempoEl) {
        const min = typeof minutosCronometroDoBloco === 'function' ? minutosCronometroDoBloco(bloco.id) : null;
        tempoEl.textContent = min ? `· ${min} min no cronômetro` : '';
    }

    preencherListaAssuntosEdital(bloco.nome);
    mostrarAssuntoSugerido(bloco.nome);

    // Sem assunto escolhido ainda: já deixa a sugestão selecionada.
    if (!document.getElementById('assuntoSelecionado').value) {
        const sug = document.getElementById('assuntoSugeridoContainer');
        if (sug && sug.style.display !== 'none' && typeof sug.onclick === 'function') sug.onclick();
    }

    abrirModal('modalAssunto');
}

function mostrarAssuntoSugerido(materiaBloco) {
    const container = document.getElementById('assuntoSugeridoContainer');
    const texto = document.getElementById('assuntoSugeridoTexto');
    container.style.display = 'none';

    if (typeof obterAssuntoSugerido !== 'function') return;
    const sugerido = obterAssuntoSugerido(materiaBloco);

    if (sugerido) {
        texto.textContent = sugerido;
        container.style.display = 'block';
        container.onclick = () => {
            document.getElementById('assuntoSelecionado').value = sugerido.replace(/^⟳\s*/, '');
            const lista = document.getElementById('listaAssuntosEdital');
            lista.querySelectorAll('.assunto-item').forEach(el => {
                const span = el.querySelector('span');
                const t = span ? span.textContent : el.textContent;
                el.classList.toggle('selected', t === sugerido.replace(/^⟳\s*/, ''));
            });
            document.getElementById('assuntoOutroContainer').style.display = 'none';
        };
    }
}

function preencherListaAssuntosEdital(materiaBloco) {
    const lista = document.getElementById('listaAssuntosEdital');
    const outroContainer = document.getElementById('assuntoOutroContainer');
    const hiddenInput = document.getElementById('assuntoSelecionado');
    lista.innerHTML = '';
    outroContainer.style.display = 'none';

    const itens = [];
    const itensVistos = new Set();

    if (planoAdotado?.edital) {
        const materiaEdital = (typeof _encontrarMateriaEditalPorId === 'function' && _encontrarMateriaEditalPorId(materiaBloco))
            || (typeof _encontrarMateriaEditalFuzzy === 'function' && _encontrarMateriaEditalFuzzy(materiaBloco));

        const materiasParaBuscar = materiaEdital ? [materiaEdital] : [];
        if (!materiaEdital) {
            const materiaBlNorm = normalizarTexto(materiaBloco);
            planoAdotado.edital.forEach(materiaObj => {
                const materiaNorm = normalizarTexto(materiaObj.materia);
                if (materiaNorm.includes(materiaBlNorm) || materiaBlNorm.includes(materiaNorm)) {
                    materiasParaBuscar.push(materiaObj);
                }
            });
        }

        materiasParaBuscar.forEach(materiaObj => {
            const topicos = materiaObj.topicos || [];
            const topicosOrdenados = [...topicos].sort((a, b) => (a.ordem || 999) - (b.ordem || 999));

            // Exibe o nome da aula no curso quando mapeado (é o que o aluno vê
            // na plataforma dele); encontrarChavesParaTexto resolve de volta
            // para as chaves oficiais do edital. Uma mesma aula pode cobrir
            // vários tópicos/subtópicos (curso_nome repetido) — dedupe para
            // não listar o mesmo nome mais de uma vez.
            topicosOrdenados.forEach(topicoObj => {
                const subtopicos = topicoObj.subtopicos || [];
                if (subtopicos.length > 0) {
                    subtopicos.forEach(sub => {
                        const nome = typeof nomeExibicaoEdital === 'function'
                            ? nomeExibicaoEdital(sub)
                            : (typeof sub === 'string' ? sub : sub?.nome || '');
                        if (nome && !itensVistos.has(nome)) {
                            itensVistos.add(nome);
                            itens.push(nome);
                        }
                    });
                } else {
                    const nome = typeof nomeExibicaoEdital === 'function'
                        ? nomeExibicaoEdital(topicoObj)
                        : topicoObj.nome;
                    if (nome && !itensVistos.has(nome)) {
                        itensVistos.add(nome);
                        itens.push(nome);
                    }
                }
            });
        });
    }

    // Sync free-text input with hidden field (replace to avoid duplicate listeners)
    const inputAssunto = document.getElementById('inputAssunto');
    const newInput = inputAssunto.cloneNode(true);
    inputAssunto.parentNode.replaceChild(newInput, inputAssunto);
    newInput.addEventListener('input', function() {
        hiddenInput.value = this.value.trim();
    });

    if (itens.length === 0) {
        outroContainer.style.display = 'block';
        newInput.focus();
        if (hiddenInput.value) newInput.value = hiddenInput.value;
        return;
    }

    itens.forEach(texto => {
        // Uma aula pode cobrir vários itens do edital: agrega o status de
        // TODOS eles (concluído só se todos estiverem concluídos, em
        // andamento se algum já foi tocado).
        const chaves = encontrarChavesParaTexto(texto);
        const statuses = chaves.map(c => editalProgresso[c]?.status || 'pendente');
        const status = statuses.length === 0 ? 'pendente'
            : statuses.every(s => itemEstudado(s)) ? 'visto'
            : statuses.some(s => s !== 'pendente') ? 'em_andamento'
            : 'pendente';

        const div = document.createElement('div');
        div.className = 'assunto-item';
        if (itemEstudado(status)) {
            div.classList.add('assunto-item--done');
        } else if (status === 'em_andamento') {
            div.classList.add('assunto-item--progress');
        }

        const statusLabel = itemEstudado(status) ? ' (estudado)' :
            status === 'em_andamento' ? ' (em andamento)' : '';

        div.innerHTML = `<span>${escapeHtml(texto)}</span>${statusLabel ? `<small style="color:var(--nc-gelo-tenue); margin-left:6px;">${statusLabel}</small>` : ''}`;
        div.addEventListener('click', () => {
            lista.querySelectorAll('.assunto-item').forEach(el => el.classList.remove('selected'));
            div.classList.add('selected');
            hiddenInput.value = texto;
            outroContainer.style.display = 'none';
            newInput.value = '';
        });
        lista.appendChild(div);
    });

    // "Outros" option at bottom
    const outroDiv = document.createElement('div');
    outroDiv.className = 'assunto-item assunto-item--outro';
    outroDiv.textContent = 'Outros (digitar)';
    outroDiv.addEventListener('click', () => {
        lista.querySelectorAll('.assunto-item').forEach(el => el.classList.remove('selected'));
        outroDiv.classList.add('selected');
        outroContainer.style.display = 'block';
        hiddenInput.value = '';
        newInput.value = '';
        newInput.focus();
    });
    lista.appendChild(outroDiv);

    // Pre-select if bloco already has assunto
    if (hiddenInput.value) {
        let found = false;
        lista.querySelectorAll('.assunto-item:not(.assunto-item--outro)').forEach(el => {
            if (el.querySelector('span')?.textContent === hiddenInput.value || el.textContent === hiddenInput.value) {
                el.classList.add('selected');
                found = true;
            }
        });
        if (!found) {
            outroDiv.classList.add('selected');
            outroContainer.style.display = 'block';
            newInput.value = hiddenInput.value;
        }
    }
}

// Todas as chaves do edital que correspondem ao texto — nome oficial OU nome
// da aula no curso (curso_nome). Uma mesma aula pode cobrir vários tópicos/
// subtópicos do edital; as chaves retornadas usam SEMPRE os nomes oficiais.
function encontrarChavesParaTexto(texto) {
    if (!planoAdotado?.edital || !texto) return [];
    const _nome = typeof nomeSubtopico === 'function' ? nomeSubtopico : (s => typeof s === 'string' ? s : s?.nome || '');
    const chaves = [];
    for (const materiaObj of planoAdotado.edital) {
        for (const topicoObj of (materiaObj.topicos || [])) {
            const subtopicos = topicoObj.subtopicos || [];
            if (subtopicos.length > 0) {
                for (const sub of subtopicos) {
                    const nomeSub = _nome(sub);
                    const cursoSub = (typeof sub === 'object' && sub) ? sub.curso_nome : null;
                    if (nomeSub === texto || cursoSub === texto) {
                        chaves.push(gerarChaveEdital(materiaObj.materia, topicoObj.nome, nomeSub));
                    }
                }
            } else if (topicoObj.nome === texto || topicoObj.curso_nome === texto) {
                chaves.push(gerarChaveEdital(materiaObj.materia, topicoObj.nome, null));
            }
        }
    }
    return chaves;
}

function encontrarChaveParaTexto(texto) {
    const chaves = encontrarChavesParaTexto(texto);
    return chaves.length > 0 ? chaves[0] : null;
}

function finalizarConclusao(questoes) {
    if (blocoEmConclusao === null) return;

    if (typeof garantirIdsBlocos === 'function') garantirIdsBlocos(blocosAtivos);
    const bloco = blocosAtivos[blocoEmConclusao];
    bloco.concluido = true;
    bloco.questoes = questoes;

    // Eventos imutáveis: gravados imediatamente (fila offline + idempotência)
    // para que a conclusão nunca se perca, mesmo se a aba fechar agora.
    let eventoQuestoesId = null;
    let eventoBlocoId = null;
    if (typeof registrarEvento === 'function') {
        eventoBlocoId = registrarEvento('bloco_concluido', {
            bloco_id: bloco.id,
            materia: bloco.nome,
            legenda: bloco.legenda,
            assunto: bloco.assunto || null,
            questoes: questoes || null
        });
        if (questoes) {
            eventoQuestoesId = registrarEvento('questoes_registradas', {
                bloco_id: bloco.id,
                materia: bloco.nome,
                assunto: bloco.assunto || null,
                feitas: questoes.feitas,
                corretas: questoes.corretas
            });
        }
    }

    // Histórico permanente (tabela estudos): uma linha por bloco concluído,
    // com o tempo do cronômetro quando ele estava ligado a este bloco.
    if (typeof registrarEstudo === 'function') {
        const minCron = typeof minutosCronometroDoBloco === 'function' ? minutosCronometroDoBloco(bloco.id) : null;
        const chavesItens = typeof encontrarChavesParaTexto === 'function' ? encontrarChavesParaTexto(bloco.assunto) : [];
        const itemIds = typeof _idItemEdital === 'function'
            ? chavesItens.map(c => { const [m, t, sub] = c.split('|'); return _idItemEdital(m, t, sub || null); }).filter(Boolean)
            : [];
        registrarEstudo(_montarRegistroEstudo(bloco, questoes, {
            ciclo: typeof cicloNumero !== 'undefined' ? cicloNumero : null,
            planoId: planoAdotado?.id || null,
            minutosCronometro: minCron,
            duracaoPlanejada: bloco.duracaoEspecifica || configuracoes.duracaoBloco,
            itemIds,
            clientEventId: eventoBlocoId
        }));
        if (minCron !== null && typeof encerrarCronometroDoBloco === 'function') encerrarCronometroDoBloco(bloco.id);
    }

    salvarEstado();
    salvarQuestoesNuvem(bloco, questoes, eventoQuestoesId);

    // Garantir vínculo matéria→edital antes de atualizar progresso
    const statusEdital = concluiuAssunto ? 'visto' : 'em_andamento';
    const matSel = typeof materiasSelecionadas !== 'undefined'
        ? materiasSelecionadas.find(m => m.nome === bloco.nome || m.legenda === bloco.legenda)
        : null;

    if (matSel && typeof reconciliarNoBloco === 'function') {
        reconciliarNoBloco(matSel, () => {
            if (typeof atualizarProgressoEdital === 'function') {
                atualizarProgressoEdital(bloco.nome, bloco.assunto, questoes, statusEdital);
            }
        });
    } else if (typeof atualizarProgressoEdital === 'function') {
        atualizarProgressoEdital(bloco.nome, bloco.assunto, questoes, statusEdital);
    }

    blocoEmConclusao = null;
    cardEmConclusao = null;
    concluiuAssunto = false;

    // Redesenha anel e grade: o anel precisa mostrar o próximo bloco e, no
    // último, oferecer "Iniciar o próximo ciclo".
    exibirCicloVisual(blocosAtivos);

    verificarConclusao();

    if (typeof verificarProgressoFase === 'function') {
        setTimeout(() => verificarProgressoFase(), 500);
    }
}

// Linha da tabela estudos para um bloco concluído. Função pura.
// Minutos: os do cronômetro, se ele estava ligado a este bloco; senão a
// duração planejada, marcada como estimada.
function _montarRegistroEstudo(bloco, questoes, opcoes) {
    const opts = opcoes || {};
    const real = Number.isFinite(opts.minutosCronometro) && opts.minutosCronometro > 0;
    const planejada = Number.isFinite(opts.duracaoPlanejada) ? opts.duracaoPlanejada : null;
    return {
        client_event_id: opts.clientEventId || (typeof gerarUUID === 'function' ? gerarUUID() : null),
        plano_id: opts.planoId || null,
        ciclo: Number.isFinite(opts.ciclo) ? opts.ciclo : null,
        bloco_id: bloco.id || null,
        legenda: bloco.legenda || null,
        materia: bloco.nome || null,
        assunto: bloco.assunto || null,
        item_ids: (opts.itemIds && opts.itemIds.length) ? opts.itemIds : null,
        questoes_feitas: questoes ? questoes.feitas : null,
        questoes_corretas: questoes ? questoes.corretas : null,
        minutos: real ? Math.round(opts.minutosCronometro) : planejada,
        minutos_estimado: !real,
        concluido_em: opts.agora || new Date().toISOString()
    };
}

async function salvarQuestoesNuvem(bloco, questoes, clientEventId) {
    if (typeof _modoVisualizacaoAluno !== 'undefined' && _modoVisualizacaoAluno) return;
    if (!supabaseConfigurado() || !questoes) return;
    const user = await getUsuarioLogado();
    if (!user) return;

    const registro = {
        bloco_index: blocosAtivos.indexOf(bloco),
        materia: bloco.nome,
        assunto: bloco.assunto || '',
        questoes_feitas: questoes.feitas,
        questoes_corretas: questoes.corretas,
        client_event_id: clientEventId || (typeof gerarUUID === 'function' ? gerarUUID() : undefined)
    };

    const { error } = await supabaseClient
        .from('questoes')
        .upsert({ ...registro, user_id: user.id }, { onConflict: 'client_event_id', ignoreDuplicates: true });

    if (error) {
        // Coluna client_event_id ausente (migração pendente): insert legado.
        const legado = await supabaseClient
            .from('questoes')
            .insert({
                user_id: user.id,
                bloco_index: registro.bloco_index,
                materia: registro.materia,
                assunto: registro.assunto,
                questoes_feitas: registro.questoes_feitas,
                questoes_corretas: registro.questoes_corretas
            });
        if (legado.error) {
            console.error('Erro ao salvar questões:', legado.error);
            // Sem rede: enfileira para reenvio idempotente no próximo sync.
            if (typeof enfileirarQuestaoPendente === 'function') enfileirarQuestaoPendente(registro);
        }
    }
}

function abrirModal(id) {
    document.getElementById(id).classList.add('active');
}

function fecharModal(id) {
    document.getElementById(id).classList.remove('active');
}
