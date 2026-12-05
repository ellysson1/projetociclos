// ── Onboarding Wizard ────────────────────────────────────────────────────────

const NIVEL_MATERIAS = { basico: 6, intermediario: 12, avancado: Infinity };

const TEMPLATES_AREA = {
    fiscal: {
        nome: 'Area Fiscal',
        descricao: 'Receita Federal, SEFAZ, ISS, ICMS',
        materias: [
            { nome: 'Portugues', legenda: 'POR', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Matematica Financeira', legenda: 'MF', importancia: 'muito', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Direito Constitucional', legenda: 'DC', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Direito Administrativo', legenda: 'DA', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Direito Tributario', legenda: 'DT', importancia: 'muito', extensao: 'muito', dificuldade: 'muito' },
            { nome: 'Contabilidade Geral', legenda: 'CGE', importancia: 'muito', extensao: 'muito', dificuldade: 'muito' },
            { nome: 'Contabilidade Pública', legenda: 'CPB', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Legislacao Tributaria', legenda: 'LT', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Auditoria', legenda: 'AUD', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'AFO', legenda: 'AFO', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Economia', legenda: 'ECO', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Comercio Internacional', legenda: 'CI', importancia: 'pouco', extensao: 'medio', dificuldade: 'medio' }
        ]
    },
    tribunais: {
        nome: 'Tribunais',
        descricao: 'TRF, TRT, TRE, STJ, STF',
        materias: [
            { nome: 'Portugues', legenda: 'POR', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Constitucional', legenda: 'DC', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Administrativo', legenda: 'DA', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Processual Civil', legenda: 'DPC', importancia: 'muito', extensao: 'muito', dificuldade: 'muito' },
            { nome: 'Direito Processual Penal', legenda: 'DPP', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Direito Civil', legenda: 'DCI', importancia: 'medio', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Penal', legenda: 'DP', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Informatica', legenda: 'INF', importancia: 'pouco', extensao: 'pouco', dificuldade: 'pouco' },
            { nome: 'Legislacao Especifica', legenda: 'LE', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Administracao Pública', legenda: 'AP', importancia: 'pouco', extensao: 'pouco', dificuldade: 'pouco' }
        ]
    },
    policial: {
        nome: 'Policial',
        descricao: 'PF, PRF, PC, PM, DEPEN',
        materias: [
            { nome: 'Portugues', legenda: 'POR', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Constitucional', legenda: 'DC', importancia: 'muito', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Direito Administrativo', legenda: 'DA', importancia: 'muito', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Direito Penal', legenda: 'DP', importancia: 'muito', extensao: 'muito', dificuldade: 'muito' },
            { nome: 'Direito Processual Penal', legenda: 'DPP', importancia: 'muito', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Legislacao Penal Especial', legenda: 'LPE', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Informatica', legenda: 'INF', importancia: 'medio', extensao: 'pouco', dificuldade: 'pouco' },
            { nome: 'Raciocinio Logico', legenda: 'RL', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Criminologia', legenda: 'CRI', importancia: 'pouco', extensao: 'pouco', dificuldade: 'medio' },
            { nome: 'Direitos Humanos', legenda: 'DH', importancia: 'pouco', extensao: 'pouco', dificuldade: 'pouco' }
        ]
    },
    controle: {
        nome: 'Controle',
        descricao: 'TCU, TCE, CGU',
        materias: [
            { nome: 'Portugues', legenda: 'POR', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Constitucional', legenda: 'DC', importancia: 'muito', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Direito Administrativo', legenda: 'DA', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Controle Externo', legenda: 'CEX', importancia: 'muito', extensao: 'muito', dificuldade: 'muito' },
            { nome: 'AFO', legenda: 'AFO', importancia: 'muito', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Contabilidade Pública', legenda: 'CPB', importancia: 'muito', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Auditoria Governamental', legenda: 'AUG', importancia: 'muito', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Economia', legenda: 'ECO', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Administracao Pública', legenda: 'AP', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'TI para Auditoria', legenda: 'TIA', importancia: 'pouco', extensao: 'medio', dificuldade: 'medio' }
        ]
    },
    gestao: {
        nome: 'Gestao e Administrativo',
        descricao: 'EPPGG, Analista Administrativo, IBGE',
        materias: [
            { nome: 'Portugues', legenda: 'POR', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Direito Constitucional', legenda: 'DC', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Direito Administrativo', legenda: 'DA', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Administracao Pública', legenda: 'AP', importancia: 'muito', extensao: 'muito', dificuldade: 'medio' },
            { nome: 'Politicas Publicas', legenda: 'PP', importancia: 'muito', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Economia', legenda: 'ECO', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'AFO', legenda: 'AFO', importancia: 'medio', extensao: 'medio', dificuldade: 'medio' },
            { nome: 'Raciocinio Logico', legenda: 'RL', importancia: 'medio', extensao: 'medio', dificuldade: 'muito' },
            { nome: 'Informatica', legenda: 'INF', importancia: 'pouco', extensao: 'pouco', dificuldade: 'pouco' }
        ]
    }
};

let _onboardingStepIdx = 0;
let _onboardingSteps = ['perfil'];
let _onboardingDados = {
    tipoPerfil: null,
    nivelConteudo: null,
    objetivo: '',
    horasSemanais: 10,
    materias: [],
    planoBase: null,
    planoAtribuicao: null,
    limitarMaterias: false,
    materiasIniciais: 6,
    materiasPorCiclo: 2
};

function _definirStepsParaPerfil(perfil) {
    switch (perfil) {
        case 'autodidata':
            return ['perfil', 'objetivo', 'horas', 'materias', 'familiaridade', 'limite', 'resumo'];
        case 'curso':
            return ['perfil', 'objetivo', 'horas', 'nivel', 'resumo'];
        case 'mentoria':
            return ['perfil', 'objetivo', 'resumo'];
        default:
            return ['perfil'];
    }
}

function abrirOnboarding() {
    _onboardingStepIdx = 0;
    _onboardingSteps = ['perfil'];
    _onboardingDados = {
        tipoPerfil: null,
        nivelConteudo: null,
        objetivo: '',
        horasSemanais: 10,
        materias: [],
        planoBase: null,
        planoAtribuicao: null,
        limitarMaterias: false,
        materiasIniciais: 6,
        materiasPorCiclo: 2
    };

    const overlay = document.getElementById('onboardingOverlay');
    overlay.style.display = 'flex';
    renderizarStepOnboarding();
}

function fecharOnboarding() {
    document.getElementById('onboardingOverlay').style.display = 'none';
}

function renderizarStepOnboarding() {
    const container = document.getElementById('onboardingConteudo');
    const progressBar = document.getElementById('onboardingProgresso');
    const totalSteps = _onboardingSteps.length;
    const currentStep = _onboardingStepIdx + 1;
    progressBar.style.width = `${(currentStep / totalSteps) * 100}%`;
    document.getElementById('onboardingStepLabel').textContent = `Etapa ${currentStep} de ${totalSteps}`;

    const stepName = _onboardingSteps[_onboardingStepIdx];
    const renderers = {
        perfil: renderStepPerfil,
        objetivo: renderStep1Objetivo,
        horas: renderStep2Horas,
        materias: renderStep3Materias,
        familiaridade: renderStep4Familiaridade,
        limite: renderStep5LimiteMaterias,
        nivel: renderStepNivel,
        resumo: renderStep6Resumo
    };

    if (renderers[stepName]) renderers[stepName](container);
}

// ── Step: Perfil ────────────────────────────────────────────────────────────

function renderStepPerfil(container) {
    const perfil = _onboardingDados.tipoPerfil;
    container.innerHTML = `
        <h2 style="font-size:24px; color:var(--nc-gelo); margin-bottom:8px;">Bem-vindo ao No Controle</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:24px;">Como você estuda? Isso define o caminho mais rápido pra começar.</p>
        <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:20px;">
            ${_renderCardPerfil('autodidata', 'Estudo por conta própria', 'Monte seu ciclo do zero ou parta de um modelo pronto. Controle total sobre matérias e configurações.', '~3 min', perfil)}
            ${_renderCardPerfil('curso', 'Tenho um curso preparatório', 'Adote o plano do seu curso e escolha seu nível. Comece a estudar em segundos.', '~1 min', perfil)}
            ${_renderCardPerfil('mentoria', 'Tenho um professor/mentor', 'Seu professor já configurou tudo. Você só precisa estudar e reportar seu progresso.', 'Automático', perfil)}
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button onclick="fecharOnboarding()" style="padding:11px 20px;">Cancelar</button>
            <button onclick="onbAvancar()" class="acao" style="padding:11px 24px;">Próximo</button>
        </div>
    `;

    container.querySelectorAll('.onb-perfil-card').forEach(card => {
        card.addEventListener('click', () => {
            _onboardingDados.tipoPerfil = card.dataset.perfil;
            _onboardingSteps = _definirStepsParaPerfil(card.dataset.perfil);
            renderStepPerfil(container);
        });
    });
}

function _renderCardPerfil(tipo, titulo, desc, tempo, perfilAtual) {
    const ativo = perfilAtual === tipo;
    const icones = { autodidata: '\u{1F3AF}', curso: '\u{1F4DA}', mentoria: '\u{1F468}‍\u{1F3EB}' };
    return `
        <button class="onb-perfil-card" data-perfil="${tipo}" style="
            display:flex; align-items:flex-start; gap:14px; padding:16px 20px; border-radius:12px; text-align:left; cursor:pointer; transition:all 0.2s;
            border:2px solid ${ativo ? 'var(--nc-amarelo)' : 'var(--nc-borda)'};
            background:${ativo ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};
        ">
            <span style="font-size:28px; line-height:1;">${icones[tipo]}</span>
            <div style="flex:1;">
                <div style="font-weight:700; font-size:15px; color:${ativo ? 'var(--nc-amarelo)' : 'var(--nc-gelo)'};">${titulo}</div>
                <div style="font-size:13px; color:var(--nc-gelo-tenue); margin-top:4px;">${desc}</div>
                <div style="font-size:11px; color:var(--nc-gelo-tenue); margin-top:6px;">${tempo}</div>
            </div>
        </button>
    `;
}

// ── Step 1: Objetivo ─────────────────────────────────────────────────────────

async function renderStep1Objetivo(container) {
    const perfil = _onboardingDados.tipoPerfil;
    const titulos = {
        autodidata: 'Qual concurso ou objetivo você esta estudando?',
        curso: 'Selecione o plano do seu curso',
        mentoria: 'Plano do seu professor'
    };
    const subtitulos = {
        autodidata: 'Vamos montar seu plano de estudos personalizado em poucos minutos.',
        curso: 'Escolha o plano do seu curso preparatório para começar.',
        mentoria: 'Conecte-se ao plano configurado pelo seu professor.'
    };

    const mostrarInput = perfil === 'autodidata';

    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">${titulos[perfil] || titulos.autodidata}</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:${mostrarInput ? '24' : '16'}px;">${subtitulos[perfil] || subtitulos.autodidata}</p>
        ${mostrarInput ? `
            <label style="font-weight:600; font-size:15px; display:block; margin-bottom:8px;">Qual concurso ou objetivo?</label>
            <input type="text" id="onbObjetivo" placeholder="Ex: TCU 2026, OAB, ENEM..." value="${_onboardingDados.objetivo}"
                style="width:100%; padding:14px; font-size:16px; border:2px solid var(--nc-borda); border-radius:10px; margin-bottom:20px;">
        ` : `<input type="hidden" id="onbObjetivo" value="${_onboardingDados.objetivo}">`}
        <div id="onbPlanosDisponiveis" style="margin-bottom:20px;"></div>
        <div style="display:flex; justify-content:space-between; gap:10px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbAvancar()" class="acao" style="padding:11px 24px;">Próximo</button>
        </div>
    `;

    const planosDiv = document.getElementById('onbPlanosDisponiveis');
    if (supabaseConfigurado()) {
        const user = await getUsuarioLogado();
        let planos = [];
        let atribuicao = null;

        if (user) {
            const { data: atrs } = await supabaseClient
                .from('plano_atribuicoes')
                .select('*, planos(*)')
                .eq('aluno_id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            if (atrs?.length && atrs[0].planos) {
                atribuicao = atrs[0];
                planos.unshift(atrs[0].planos);
            }
        }

        const publicos = await carregarPlanosPublicos();
        publicos.forEach(p => {
            if (!planos.some(pp => pp.id === p.id)) planos.push(p);
        });

        if (planos.length > 0) {
            const label = perfil === 'autodidata' ? 'Ou escolha um plano pronto:' : 'Planos disponíveis:';
            planosDiv.innerHTML = `<p style="font-size:14px; color:var(--nc-gelo-fraco); margin-bottom:10px; font-weight:600;">${label}</p>`;
            planos.forEach(p => {
                const isAtribuido = atribuicao?.planos?.id === p.id;
                const card = document.createElement('div');
                card.style.cssText = `padding:12px 16px; border:2px solid ${_onboardingDados.planoBase?.id === p.id ? 'var(--nc-amarelo)' : (isAtribuido ? 'var(--nc-info)' : 'var(--nc-borda)')}; border-radius:10px; margin-bottom:8px; cursor:pointer; transition:all 0.2s; background:${_onboardingDados.planoBase?.id === p.id ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};`;
                card.innerHTML = `
                    <div style="display:flex; align-items:center; gap:8px;">
                        ${isAtribuido ? '<span style="background:var(--nc-superficie-alta); color:var(--nc-gelo); font-size:10px; padding:2px 8px; border-radius:10px; font-weight:700;">ATRIBUIDO</span>' : ''}
                        <strong style="font-size:15px;">${p.nome}</strong>
                    </div>
                    <p style="font-size:13px; color:var(--nc-gelo-tenue); margin-top:4px;">${(p.materias || []).length} matérias${p.configuracoes?.horasSemanais ? ' | ' + p.configuracoes.horasSemanais + 'h/sem' : ''}</p>
                `;
                card.addEventListener('click', () => {
                    _onboardingDados.planoBase = p;
                    _onboardingDados.planoAtribuicao = isAtribuido ? atribuicao : null;
                    _onboardingDados.objetivo = p.nome;
                    document.getElementById('onbObjetivo').value = p.nome;
                    const cfg = { ...(p.configuracoes || {}), ...(atribuicao?.configuracoes || {}) };
                    if (cfg.horasSemanais) _onboardingDados.horasSemanais = cfg.horasSemanais;
                    _onboardingDados.materias = (p.materias || []).map(m => ({
                        nome: m.nome,
                        legenda: m.legenda,
                        fase: m.fase || 1,
                        importancia: pesoParaNivel(m.peso),
                        extensao: pesoParaNivel(m.extensao),
                        dificuldade: pesoParaNivel(m.dificuldade)
                    }));
                    renderStep1Objetivo(container);
                });
                planosDiv.appendChild(card);
            });
        } else if (perfil !== 'autodidata') {
            planosDiv.innerHTML = '<p style="color:var(--nc-gelo-tenue); font-size:14px;">Nenhum plano disponível. Peca o código ao seu professor ou curso.</p>';
        }
    }
}

// ── Step 2: Horas ────────────────────────────────────────────────────────────

function renderStep2Horas(container) {
    const opcoes = [5, 10, 15, 20, 25, 30, 40];
    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">Quanto tempo você tem por semana?</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:24px;">Escolha a opção mais próxima da sua realidade. Você pode ajustar depois.</p>
        <div style="display:flex; flex-wrap:wrap; gap:12px; justify-content:center; margin-bottom:20px;">
            ${opcoes.map(h => `
                <button class="onb-hora-btn" data-horas="${h}" style="
                    width:80px; height:80px; border-radius:12px; font-size:20px; font-weight:700;
                    border:2px solid ${_onboardingDados.horasSemanais === h ? 'var(--nc-amarelo)' : 'var(--nc-borda)'};
                    background:${_onboardingDados.horasSemanais === h ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};
                    color:${_onboardingDados.horasSemanais === h ? 'var(--nc-amarelo)' : 'var(--nc-gelo)'};
                    cursor:pointer; transition:all 0.2s;
                ">${h}h</button>
            `).join('')}
        </div>
        <div style="text-align:center; margin-bottom:20px;">
            <label style="font-size:14px; color:var(--nc-gelo-fraco);">Ou digite um valor:</label>
            <input type="number" id="onbHorasCustom" value="${_onboardingDados.horasSemanais}" min="1" max="80"
                style="width:80px; text-align:center; padding:8px; font-size:16px; border:2px solid var(--nc-borda); border-radius:8px; margin-left:8px;">
        </div>
        <div style="display:flex; justify-content:space-between; gap:10px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbAvancar()" class="acao" style="padding:11px 24px;">Próximo</button>
        </div>
    `;

    container.querySelectorAll('.onb-hora-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            _onboardingDados.horasSemanais = parseInt(btn.dataset.horas);
            document.getElementById('onbHorasCustom').value = _onboardingDados.horasSemanais;
            renderStep2Horas(container);
        });
    });

    document.getElementById('onbHorasCustom').addEventListener('change', (e) => {
        _onboardingDados.horasSemanais = parseInt(e.target.value) || 10;
    });
}

// ── Step 3: Materias ─────────────────────────────────────────────────────────

function renderStep3Materias(container) {
    const temMaterias = _onboardingDados.materias.length > 0;
    const templateKeys = Object.keys(TEMPLATES_AREA);
    const templateCards = templateKeys.map(key => {
        const t = TEMPLATES_AREA[key];
        return `<button class="onb-template-btn" data-template="${key}" style="
            flex:1; min-width:140px; padding:12px 10px; border-radius:10px; text-align:center; cursor:pointer; transition:all 0.2s;
            border:2px solid var(--nc-borda); background:var(--nc-superficie);
        ">
            <div style="font-weight:700; font-size:14px; color:var(--nc-info);">${t.nome}</div>
            <div style="font-size:11px; color:var(--nc-gelo-tenue); margin-top:2px;">${t.descricao}</div>
            <div style="font-size:11px; color:var(--nc-gelo-tenue); margin-top:4px;">${t.materias.length} matérias</div>
        </button>`;
    }).join('');

    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">Quais matérias você vai estudar?</h2>
        ${!temMaterias ? `
        <p style="color:var(--nc-gelo-fraco); margin-bottom:12px;">Escolha um modelo pronto ou adicione manualmente.</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;">${templateCards}</div>
        <div style="border-top:1px solid var(--nc-borda); padding-top:12px; margin-bottom:12px;">
            <p style="font-size:13px; color:var(--nc-gelo-tenue); margin-bottom:8px;">Ou adicione uma por uma:</p>
        </div>
        ` : `
        <p style="color:var(--nc-gelo-fraco); margin-bottom:12px;">Adicione ou remova como quiser. <button id="onbLimparMaterias" style="background:none; border:none; color:var(--nc-alerta); cursor:pointer; font-size:13px; text-decoration:underline;">Limpar e escolher outro modelo</button></p>
        `}
        <div id="onbMateriasLista" style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;"></div>
        <div style="display:flex; gap:8px; margin-bottom:20px;">
            <input type="text" id="onbNovaMateriaNome" placeholder="Nome da matéria" style="flex:2; padding:10px; border:2px solid var(--nc-borda); border-radius:8px; font-size:14px;">
            <input type="text" id="onbNovaMateriaSigla" placeholder="Sigla" maxlength="3" style="width:70px; padding:10px; border:2px solid var(--nc-borda); border-radius:8px; font-size:14px; text-transform:uppercase;">
            <button id="onbBtnAddMateria" style="background:var(--nc-sucesso); color:var(--nc-gelo); border:none; border-radius:8px; padding:10px 16px; cursor:pointer; font-weight:600; white-space:nowrap;">+ Adicionar</button>
        </div>
        <div style="display:flex; justify-content:space-between; gap:10px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbAvancar()" class="acao" style="padding:11px 24px;">Próximo</button>
        </div>
    `;

    const lista = document.getElementById('onbMateriasLista');
    _onboardingDados.materias.forEach((m, idx) => {
        const chip = document.createElement('div');
        chip.style.cssText = 'display:inline-flex; align-items:center; gap:6px; padding:8px 14px; background:var(--nc-info-fundo); border-radius:20px; font-size:14px; font-weight:500; color:var(--nc-info);';
        chip.innerHTML = `<span>${m.legenda} — ${m.nome}</span><span class="onb-remove-materia" data-idx="${idx}" style="cursor:pointer; font-size:16px; color:var(--nc-alerta); font-weight:700;">&times;</span>`;
        lista.appendChild(chip);
    });

    lista.querySelectorAll('.onb-remove-materia').forEach(btn => {
        btn.addEventListener('click', () => {
            _onboardingDados.materias.splice(parseInt(btn.dataset.idx), 1);
            renderStep3Materias(container);
        });
    });

    document.getElementById('onbBtnAddMateria').addEventListener('click', () => {
        const nome = document.getElementById('onbNovaMateriaNome').value.trim();
        const sigla = document.getElementById('onbNovaMateriaSigla').value.trim().toUpperCase();
        if (!nome || !sigla) { alert('Preencha nome e sigla.'); return; }
        if (sigla.length > 3) { alert('Sigla deve ter no máximo 3 letras.'); return; }
        if (_onboardingDados.materias.some(m => m.legenda === sigla)) { alert('Sigla já existe.'); return; }
        _onboardingDados.materias.push({
            nome, legenda: sigla, fase: 1,
            importancia: 'medio', extensao: 'medio', dificuldade: 'medio'
        });
        renderStep3Materias(container);
    });

    container.querySelectorAll('.onb-template-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const template = TEMPLATES_AREA[btn.dataset.template];
            if (!template) return;
            _onboardingDados.materias = template.materias.map(m => ({ ...m, fase: 1 }));
            renderStep3Materias(container);
        });
    });

    const btnLimpar = document.getElementById('onbLimparMaterias');
    if (btnLimpar) {
        btnLimpar.addEventListener('click', () => {
            _onboardingDados.materias = [];
            renderStep3Materias(container);
        });
    }
}

// ── Step 4: Familiaridade ────────────────────────────────────────────────────

function renderStep4Familiaridade(container) {
    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">Como você avalia cada matéria?</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:20px;">Responda rapidamente — não precisa ser perfeito, você pode ajustar depois.</p>
        <div id="onbFamiliaridadeLista" style="max-height:400px; overflow-y:auto;"></div>
        <div style="display:flex; justify-content:space-between; gap:10px; margin-top:20px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbAvancar()" class="acao" style="padding:11px 24px;">Próximo</button>
        </div>
    `;

    const lista = document.getElementById('onbFamiliaridadeLista');
    _onboardingDados.materias.forEach((m, idx) => {
        const card = document.createElement('div');
        card.style.cssText = 'border:1px solid var(--nc-borda); border-radius:10px; padding:14px; margin-bottom:12px; background:var(--nc-superficie);';
        card.innerHTML = `
            <div style="font-weight:700; font-size:15px; color:var(--nc-gelo); margin-bottom:10px;">${m.legenda} — ${m.nome}</div>
            <div style="display:grid; grid-template-columns:1fr; gap:8px;">
                <div>
                    <span style="font-size:13px; color:var(--nc-gelo-fraco); font-weight:600;">Quanto cai na prova?</span>
                    <div style="display:flex; gap:6px; margin-top:4px;">
                        ${renderBotoesNivel(idx, 'importancia', m.importancia, ['Pouco', 'Médio', 'Muito'])}
                    </div>
                </div>
                <div>
                    <span style="font-size:13px; color:var(--nc-gelo-fraco); font-weight:600;">Extensão do conteúdo?</span>
                    <div style="display:flex; gap:6px; margin-top:4px;">
                        ${renderBotoesNivel(idx, 'extensao', m.extensao, ['Curto', 'Médio', 'Extenso'])}
                    </div>
                </div>
                <div>
                    <span style="font-size:13px; color:var(--nc-gelo-fraco); font-weight:600;">Sua dificuldade?</span>
                    <div style="display:flex; gap:6px; margin-top:4px;">
                        ${renderBotoesNivel(idx, 'dificuldade', m.dificuldade, ['Fácil', 'OK', 'Difícil'])}
                    </div>
                </div>
            </div>
        `;
        lista.appendChild(card);
    });

    lista.querySelectorAll('.onb-nivel-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.idx);
            const campo = btn.dataset.campo;
            const valor = btn.dataset.valor;
            _onboardingDados.materias[idx][campo] = valor;
            renderStep4Familiaridade(container);
        });
    });
}

function renderBotoesNivel(idx, campo, valorAtual, labels) {
    const valores = ['pouco', 'medio', 'muito'];
    if (campo === 'extensao') valores[0] = 'pouco';
    if (campo === 'dificuldade') valores[2] = 'muito';
    return labels.map((label, i) => {
        const val = valores[i];
        const ativo = valorAtual === val;
        const cores = ['var(--nc-sucesso)', 'var(--nc-atencao)', 'var(--nc-alerta)'];
        return `<button class="onb-nivel-btn" data-idx="${idx}" data-campo="${campo}" data-valor="${val}" style="
            flex:1; padding:6px 4px; border-radius:6px; font-size:13px; font-weight:600; cursor:pointer; border:2px solid ${ativo ? cores[i] : 'var(--nc-borda)'};
            background:${ativo ? cores[i] + '22' : 'var(--nc-superficie)'}; color:${ativo ? cores[i] : 'var(--nc-gelo-tenue)'}; transition:all 0.15s;
        ">${label}</button>`;
    }).join('');
}

// ── Step 5: Limite de materias no ciclo inicial ─────────────────────────────

function renderStep5LimiteMaterias(container) {
    const total = _onboardingDados.materias.length;
    const limitarAtivo = _onboardingDados.limitarMaterias;

    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">Quantas matérias no primeiro ciclo?</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:24px;">Você pode começar com todas ou ir adicionando aos poucos conforme avanca.</p>

        <div style="display:flex; gap:12px; margin-bottom:20px;">
            <button class="onb-limite-opt" data-limitar="false" style="
                flex:1; padding:16px; border-radius:12px; text-align:center; cursor:pointer; transition:all 0.2s;
                border:2px solid ${!limitarAtivo ? 'var(--nc-amarelo)' : 'var(--nc-borda)'};
                background:${!limitarAtivo ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};
            ">
                <div style="font-size:24px; margin-bottom:4px;">\u{1F4DA}</div>
                <div style="font-weight:700; font-size:15px; color:${!limitarAtivo ? 'var(--nc-amarelo)' : 'var(--nc-gelo)'};">Todas (${total})</div>
                <div style="font-size:12px; color:var(--nc-gelo-tenue); margin-top:2px;">Desde o primeiro ciclo</div>
            </button>
            <button class="onb-limite-opt" data-limitar="true" style="
                flex:1; padding:16px; border-radius:12px; text-align:center; cursor:pointer; transition:all 0.2s;
                border:2px solid ${limitarAtivo ? 'var(--nc-amarelo)' : 'var(--nc-borda)'};
                background:${limitarAtivo ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};
            ">
                <div style="font-size:24px; margin-bottom:4px;">\u{1F3AF}</div>
                <div style="font-weight:700; font-size:15px; color:${limitarAtivo ? 'var(--nc-amarelo)' : 'var(--nc-gelo)'};">Gradual</div>
                <div style="font-size:12px; color:var(--nc-gelo-tenue); margin-top:2px;">Começar com poucas, crescer aos poucos</div>
            </button>
        </div>

        <div id="onbLimiteConfig" style="display:${limitarAtivo ? 'block' : 'none'}; background:var(--nc-superficie-alta); border-radius:12px; padding:16px; margin-bottom:20px;">
            <div style="margin-bottom:16px;">
                <label style="font-size:14px; font-weight:600; color:var(--nc-gelo-fraco); display:block; margin-bottom:6px;">Matérias no ciclo inicial:</label>
                <div style="display:flex; align-items:center; gap:12px;">
                    <input type="range" id="onbMateriasIniciais" min="1" max="${total}" value="${_onboardingDados.materiasIniciais}" style="flex:1;">
                    <span id="onbMateriasIniciaisLabel" style="font-size:20px; font-weight:700; color:var(--nc-info); min-width:30px; text-align:center;">${Math.min(_onboardingDados.materiasIniciais, total)}</span>
                </div>
            </div>
            <div>
                <label style="font-size:14px; font-weight:600; color:var(--nc-gelo-fraco); display:block; margin-bottom:6px;">Novas matérias a cada avanço:</label>
                <div style="display:flex; gap:8px;">
                    ${[1, 2, 3, 4].map(n => `
                        <button class="onb-incremento-btn" data-val="${n}" style="
                            flex:1; padding:10px; border-radius:8px; font-size:16px; font-weight:700; cursor:pointer; transition:all 0.15s;
                            border:2px solid ${_onboardingDados.materiasPorCiclo === n ? 'var(--nc-amarelo)' : 'var(--nc-borda)'};
                            background:${_onboardingDados.materiasPorCiclo === n ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};
                            color:${_onboardingDados.materiasPorCiclo === n ? 'var(--nc-amarelo)' : 'var(--nc-gelo-tenue)'};
                        ">+${n}</button>
                    `).join('')}
                </div>
            </div>
            <p style="font-size:12px; color:var(--nc-gelo-tenue); margin-top:12px;">As matérias serao priorizadas pela importancia e dificuldade que você definiu.</p>
        </div>

        <div style="display:flex; justify-content:space-between; gap:10px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbAvancar()" style="background:var(--nc-superficie-alta); padding:10px 24px; border-radius:8px; color:var(--nc-gelo); border:none; cursor:pointer; font-weight:600;">Ver Resumo &rarr;</button>
        </div>
    `;

    container.querySelectorAll('.onb-limite-opt').forEach(btn => {
        btn.addEventListener('click', () => {
            _onboardingDados.limitarMaterias = btn.dataset.limitar === 'true';
            renderStep5LimiteMaterias(container);
        });
    });

    const slider = document.getElementById('onbMateriasIniciais');
    const sliderLabel = document.getElementById('onbMateriasIniciaisLabel');
    if (slider) {
        slider.addEventListener('input', () => {
            _onboardingDados.materiasIniciais = parseInt(slider.value);
            if (sliderLabel) sliderLabel.textContent = slider.value;
        });
    }

    container.querySelectorAll('.onb-incremento-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            _onboardingDados.materiasPorCiclo = parseInt(btn.dataset.val);
            renderStep5LimiteMaterias(container);
        });
    });
}

// ── Step: Nivel (Curso) ─────────────────────────────────────────────────────

function renderStepNivel(container) {
    const materias = _onboardingDados.materias;
    const total = materias.length;
    const nivel = _onboardingDados.nivelConteudo;

    const sorted = [...materias].sort((a, b) => {
        const prioMap = { muito: 3, medio: 2, pouco: 1 };
        const pa = (prioMap[a.importancia] || 2) * 10 + (prioMap[a.dificuldade] || 2);
        const pb = (prioMap[b.importancia] || 2) * 10 + (prioMap[b.dificuldade] || 2);
        return pb - pa;
    });

    const niveis = [
        { id: 'basico', titulo: 'Basico', icone: '\u{1F331}', qtd: Math.min(6, total), desc: 'Foco nas disciplinas mais importantes' },
        { id: 'intermediario', titulo: 'Intermediario', icone: '\u{1F4C8}', qtd: Math.min(12, total), desc: 'Cobertura ampliada do edital' },
        { id: 'avancado', titulo: 'Avancado', icone: '\u{1F3C6}', qtd: total, desc: 'Cobertura completa' }
    ];

    const niveisUnicos = niveis.filter((n, i) => i === 0 || n.qtd !== niveis[i - 1].qtd);

    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">Qual seu nível de estudo?</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:24px;">Escolha quantas matérias você quer estudar agora. As demais serao adicionadas conforme você avanca.</p>
        <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:20px;">
            ${niveisUnicos.map(n => {
                const ativo = nivel === n.id;
                const materiasDoNivel = sorted.slice(0, n.qtd);
                const materiasRestantes = sorted.slice(n.qtd);
                return `
                    <button class="onb-nivel-card" data-nivel="${n.id}" style="
                        padding:16px 20px; border-radius:12px; text-align:left; cursor:pointer; transition:all 0.2s;
                        border:2px solid ${ativo ? 'var(--nc-amarelo)' : 'var(--nc-borda)'};
                        background:${ativo ? 'var(--nc-superficie-topo)' : 'var(--nc-superficie)'};
                    ">
                        <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                            <span style="font-size:24px;">${n.icone}</span>
                            <div>
                                <div style="font-weight:700; font-size:15px; color:${ativo ? 'var(--nc-amarelo)' : 'var(--nc-gelo)'};">${n.titulo}</div>
                                <div style="font-size:12px; color:var(--nc-gelo-tenue);">${n.qtd} matéria${n.qtd !== 1 ? 's' : ''} — ${n.desc}</div>
                            </div>
                        </div>
                        <div style="display:flex; flex-wrap:wrap; gap:4px;">
                            ${materiasDoNivel.map(m => `<span style="padding:2px 8px; border-radius:8px; font-size:11px; font-weight:600; background:${ativo ? 'var(--nc-borda)' : 'var(--nc-superficie-topo)'}; color:var(--nc-info);">${m.legenda}</span>`).join('')}
                            ${materiasRestantes.length > 0 ? `<span style="padding:2px 8px; border-radius:8px; font-size:11px; color:var(--nc-gelo-tenue); background:var(--nc-superficie-alta);">+${materiasRestantes.length} depois</span>` : ''}
                        </div>
                    </button>
                `;
            }).join('')}
        </div>
        <div style="display:flex; justify-content:space-between; gap:10px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbAvancar()" style="background:var(--nc-superficie-alta); padding:10px 24px; border-radius:8px; color:var(--nc-gelo); border:none; cursor:pointer; font-weight:600;">Ver Resumo &rarr;</button>
        </div>
    `;

    container.querySelectorAll('.onb-nivel-card').forEach(card => {
        card.addEventListener('click', () => {
            const nivelId = card.dataset.nivel;
            _onboardingDados.nivelConteudo = nivelId;
            const qtd = NIVEL_MATERIAS[nivelId];
            if (qtd >= total) {
                _onboardingDados.limitarMaterias = false;
            } else {
                _onboardingDados.limitarMaterias = true;
                _onboardingDados.materiasIniciais = qtd;
                _onboardingDados.materiasPorCiclo = qtd <= 6 ? 2 : 3;
            }
            renderStepNivel(container);
        });
    });
}

// ── Step: Resumo ────────────────────────────────────────────────────────────

function renderStep6Resumo(container) {
    const dados = _onboardingDados;
    const materias = dados.materias;
    const horas = dados.horasSemanais;
    const duracaoBloco = configuracoes?.duracaoBloco || 60;
    const totalBlocos = Math.floor((horas * 60) / duracaoBloco);
    const perfil = dados.tipoPerfil;

    const materiasComFase = _calcularFasesMaterias(materias);
    const materiasAtivas = materiasComFase.filter(m => m.fase === 1);
    const blocosPorMateria = _simularBlocos(materiasAtivas, totalBlocos);
    const materiasProxFases = materiasComFase.filter(m => m.fase > 1);

    const perfilLabels = { autodidata: 'Autodidata', curso: 'Aluno de Curso', mentoria: 'Mentoria' };
    const nivelLabels = { basico: 'Basico', intermediario: 'Intermediario', avancado: 'Avancado' };

    container.innerHTML = `
        <h2 style="font-size:22px; color:var(--nc-gelo); margin-bottom:8px;">Tudo pronto!</h2>
        <p style="color:var(--nc-gelo-fraco); margin-bottom:20px;">Confira o resumo e gere seu ciclo de estudos.</p>

        <div style="background:var(--nc-superficie-alta); border-radius:12px; padding:20px; margin-bottom:20px;">
            <div style="display:flex; justify-content:space-around; text-align:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
                <div>
                    <div style="font-size:32px; font-weight:700; color:var(--nc-info);">${horas}h</div>
                    <div style="font-size:13px; color:var(--nc-gelo-tenue);">por semana</div>
                </div>
                <div>
                    <div style="font-size:32px; font-weight:700; color:var(--nc-info);">${materiasAtivas.length}</div>
                    <div style="font-size:13px; color:var(--nc-gelo-tenue);">matérias${materiasProxFases.length > 0 ? ` (de ${materias.length})` : ''}</div>
                </div>
                <div>
                    <div style="font-size:32px; font-weight:700; color:var(--nc-info);">${totalBlocos}</div>
                    <div style="font-size:13px; color:var(--nc-gelo-tenue);">blocos de ${duracaoBloco}min</div>
                </div>
            </div>

            ${perfil ? `
                <div style="display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap;">
                    <span style="padding:4px 12px; border-radius:12px; font-size:12px; font-weight:600; background:var(--nc-info-fundo); color:var(--nc-info);">${perfilLabels[perfil] || perfil}</span>
                    ${dados.nivelConteudo ? `<span style="padding:4px 12px; border-radius:12px; font-size:12px; font-weight:600; background:var(--nc-sucesso-fundo); color:var(--nc-sucesso);">${nivelLabels[dados.nivelConteudo]}</span>` : ''}
                    ${dados.planoBase ? `<span style="padding:4px 12px; border-radius:12px; font-size:12px; font-weight:600; background:var(--nc-atencao-fundo); color:var(--nc-atencao);">${dados.planoBase.nome}</span>` : ''}
                </div>
            ` : ''}

            <div style="margin-bottom:12px;">
                <div style="font-size:13px; font-weight:600; color:var(--nc-gelo-fraco); margin-bottom:8px;">Distribuição dos blocos:</div>
                ${blocosPorMateria.map(b => {
                    const cor = b.importancia === 'muito' ? 'var(--nc-alerta)' : b.importancia === 'medio' ? 'var(--nc-atencao)' : 'var(--nc-sucesso)';
                    const pct = totalBlocos > 0 ? Math.round((b.qtd / totalBlocos) * 100) : 0;
                    return `
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                            <span style="font-size:12px; font-weight:600; color:${cor}; min-width:36px;">${b.legenda}</span>
                            <div style="flex:1; height:20px; background:var(--nc-superficie-alta); border-radius:10px; overflow:hidden;">
                                <div style="height:100%; width:${pct}%; background:${cor}; border-radius:10px; min-width:${b.qtd > 0 ? '8px' : '0'}; transition:width 0.3s;"></div>
                            </div>
                            <span style="font-size:13px; font-weight:700; color:var(--nc-gelo); min-width:44px; text-align:right;">${b.qtd} ${b.meioBloco ? '(½)' : ''}</span>
                        </div>
                    `;
                }).join('')}
            </div>

            ${materiasProxFases.length > 0 ? `
                <div style="border-top:1px solid var(--nc-borda); padding-top:12px; margin-top:8px;">
                    <div style="font-size:12px; color:var(--nc-gelo-tenue); margin-bottom:6px;">Entram nas próximas fases (+${_onboardingDados.materiasPorCiclo} por avanço):</div>
                    <div style="display:flex; flex-wrap:wrap; gap:4px;">
                        ${materiasProxFases.map(m => `<span style="padding:3px 8px; border-radius:8px; font-size:11px; font-weight:600; background:var(--nc-superficie-alta); color:var(--nc-gelo-tenue); border:1px solid var(--nc-borda);">${m.legenda}</span>`).join('')}
                    </div>
                </div>
            ` : ''}
        </div>

        <div style="display:flex; justify-content:space-between; gap:10px;">
            <button onclick="onbVoltar()" style="padding:11px 20px;">&larr; Voltar</button>
            <button onclick="onbFinalizar()" style="background:linear-gradient(135deg, var(--nc-sucesso), var(--nc-sucesso)); padding:14px 32px; border-radius:10px; color:var(--nc-gelo); border:none; cursor:pointer; font-weight:700; font-size:16px; box-shadow:0 4px 12px rgba(76,175,80,.3);">Gerar Meu Ciclo!</button>
        </div>
    `;
}

function _calcularFasesMaterias(materias) {
    if (!_onboardingDados.limitarMaterias || materias.length === 0) {
        return materias.map(m => ({ ...m, fase: m.fase || 1 }));
    }

    const iniciais = Math.max(1, Math.min(_onboardingDados.materiasIniciais, materias.length));
    const porCiclo = _onboardingDados.materiasPorCiclo || 2;

    const sorted = [...materias].sort((a, b) => {
        const prioMap = { muito: 3, medio: 2, pouco: 1 };
        const pa = (prioMap[a.importancia] || 2) * 10 + (prioMap[a.dificuldade] || 2);
        const pb = (prioMap[b.importancia] || 2) * 10 + (prioMap[b.dificuldade] || 2);
        return pb - pa;
    });

    return sorted.map((m, idx) => {
        if (idx < iniciais) return { ...m, fase: 1 };
        const cicloExtra = Math.ceil((idx - iniciais + 1) / porCiclo);
        return { ...m, fase: 1 + cicloExtra };
    });
}

function _simularBlocos(materias, totalBlocos) {
    if (materias.length === 0) return [];

    const blocos = materias.map(m => {
        const peso = nivelParaPeso(m.importancia);
        const ext = nivelParaPeso(m.extensao);
        const dif = nivelParaPeso(m.dificuldade);
        const vp = peso * 0.5 + ext * 0.25 + dif * 0.25;
        return { legenda: m.legenda, importancia: m.importancia, valorPonderado: vp, meioBloco: false, qtd: 0 };
    });

    const totalP = blocos.reduce((s, b) => s + b.valorPonderado, 0);
    if (totalP === 0) return blocos;

    blocos.forEach(b => {
        b._share = (b.valorPonderado / totalP) * totalBlocos;
        b.qtd = Math.floor(b._share);
    });

    let atribuidos = blocos.reduce((s, b) => s + b.qtd, 0);
    const restos = blocos.map(b => ({ b, r: b._share - b.qtd })).sort((a, b) => b.r - a.r);
    let i = 0;
    while (atribuidos < totalBlocos && restos.length > 0) {
        restos[i % restos.length].b.qtd++;
        atribuidos++;
        i++;
        if (i > restos.length * 2) break;
    }

    blocos.forEach(b => { delete b._share; });
    return blocos;
}

// ── Navigation ───────────────────────────────────────────────────────────────

function onbAvancar() {
    const stepName = _onboardingSteps[_onboardingStepIdx];

    if (stepName === 'perfil') {
        if (!_onboardingDados.tipoPerfil) { alert('Escolha como você estuda.'); return; }
        _onboardingSteps = _definirStepsParaPerfil(_onboardingDados.tipoPerfil);
    }
    if (stepName === 'objetivo') {
        _onboardingDados.objetivo = document.getElementById('onbObjetivo')?.value?.trim() || '';
        if (_onboardingDados.tipoPerfil !== 'autodidata' && !_onboardingDados.planoBase) {
            alert('Selecione um plano para continuar.');
            return;
        }
    }
    if (stepName === 'horas') {
        _onboardingDados.horasSemanais = parseInt(document.getElementById('onbHorasCustom')?.value) || 10;
    }
    if (stepName === 'materias' && _onboardingDados.materias.length === 0) {
        alert('Adicione pelo menos uma matéria.');
        return;
    }
    if (stepName === 'limite') {
        if (_onboardingDados.limitarMaterias) {
            _onboardingDados.materiasIniciais = parseInt(document.getElementById('onbMateriasIniciais')?.value) || 6;
        }
    }
    if (stepName === 'nivel') {
        if (!_onboardingDados.nivelConteudo) { alert('Escolha um nível.'); return; }
    }

    // For Curso: skip nivel step if plan has <= 6 materias
    if (stepName === 'horas' && _onboardingDados.tipoPerfil === 'curso') {
        const nextStep = _onboardingSteps[_onboardingStepIdx + 1];
        if (nextStep === 'nivel' && _onboardingDados.materias.length <= 6) {
            _onboardingDados.nivelConteudo = 'avancado';
            _onboardingDados.limitarMaterias = false;
            _onboardingStepIdx++;
        }
    }

    _onboardingStepIdx++;
    renderizarStepOnboarding();
}

function onbVoltar() {
    if (_onboardingStepIdx > 0) {
        // If going back from a step after perfil, check if we skipped nivel
        const prevStep = _onboardingSteps[_onboardingStepIdx - 1];
        if (prevStep === 'nivel' && _onboardingDados.tipoPerfil === 'curso' && _onboardingDados.materias.length <= 6) {
            _onboardingStepIdx -= 2;
        } else {
            _onboardingStepIdx--;
        }
        if (_onboardingStepIdx < 0) _onboardingStepIdx = 0;
        if (_onboardingSteps[_onboardingStepIdx] === 'perfil') {
            _onboardingSteps = _definirStepsParaPerfil(_onboardingDados.tipoPerfil || 'autodidata');
        }
        renderizarStepOnboarding();
    }
}

// ── Finalizar ────────────────────────────────────────────────────────────────

function onbFinalizar() {
    const dados = _onboardingDados;

    // Apply profile and nivel to globals
    tipoPerfil = dados.tipoPerfil;
    nivelConteudo = dados.nivelConteudo;

    // Set hours
    document.getElementById('horasSemanais').value = dados.horasSemanais;
    const editInput = document.getElementById('horasSemanaisEdit');
    if (editInput) editInput.value = dados.horasSemanais;

    // Apply phase assignments from limiter
    const materiasComFase = _calcularFasesMaterias(dados.materias);

    // Convert materias and set globals
    coresUsadas = [];
    const todasMaterias = materiasComFase.map(m => ({
        nome: m.nome,
        legenda: m.legenda,
        fase: m.fase || 1,
        peso: nivelParaPeso(m.importancia),
        extensao: nivelParaPeso(m.extensao),
        dificuldade: nivelParaPeso(m.dificuldade),
        cor: gerarCorUnica()
    }));
    const materiasDoPlano = todasMaterias.filter(m => m.fase <= 1);
    materiasList = materiasDoPlano.map(m => ({ nome: m.nome, legenda: m.legenda }));
    materiasSelecionadas = materiasDoPlano;

    const maxFaseCalculada = Math.max(1, ...todasMaterias.map(m => m.fase || 1));

    if (dados.planoBase) {
        const plano = dados.planoBase;
        const materiasPlano = plano.materias || [];
        if (dados.limitarMaterias) {
            materiasPlano.forEach(mp => {
                const match = todasMaterias.find(tm => tm.legenda === mp.legenda);
                if (match) mp.fase = match.fase;
            });
        }
        const maxFase = Math.max(1, ...materiasPlano.map(m => m.fase || 1));
        faseAtual = 1;
        planoAdotado = {
            id: plano.id,
            nome: plano.nome,
            edital: plano.edital || null,
            materias: materiasPlano,
            maxFase,
            regras_evolucao: plano.regras_evolucao || []
        };

        const cfgPlano = plano.configuracoes || {};
        const cfgAtrib = dados.planoAtribuicao?.configuracoes || {};
        const cfg = { ...cfgPlano, ...cfgAtrib };
        if (cfg.duracaoBloco) configuracoes.duracaoBloco = cfg.duracaoBloco;
        if (cfg.intervaloEntreBlocos !== undefined) configuracoes.intervaloEntreBlocos = cfg.intervaloEntreBlocos;
        if (cfg.blocosPorSessao) configuracoes.blocosPorSessao = cfg.blocosPorSessao;

        modosMateria = dados.planoAtribuicao?.modos_materia || {};

        if (typeof atualizarVisibilidadeEdital === 'function') atualizarVisibilidadeEdital();
        if (planoAdotado.edital && typeof carregarEditalProgresso === 'function') {
            carregarEditalProgresso().then(() => {
                if (typeof renderizarEdital === 'function') renderizarEdital();
            });
        }
    } else if (maxFaseCalculada > 1) {
        faseAtual = 1;
        planoAdotado = {
            id: null,
            nome: dados.objetivo || 'Ciclo Manual',
            edital: null,
            materias: todasMaterias,
            maxFase: maxFaseCalculada,
            regras_evolucao: []
        };
    }

    inicializarSelecaoMaterias();
    carregarConfiguracoes();
    preencherTabelaVariaveis();

    materiasSelecionadas.forEach(m => {
        const pesoInput = document.getElementsByName(`peso-${m.legenda}`)[0];
        const extInput = document.getElementsByName(`extensao-${m.legenda}`)[0];
        const difInput = document.getElementsByName(`dificuldade-${m.legenda}`)[0];
        if (pesoInput) pesoInput.value = m.peso;
        if (extInput) extInput.value = m.extensao;
        if (difInput) difInput.value = m.dificuldade;
    });

    calcularBlocos();

    fecharOnboarding();

    // Quem segue um plano (curso ou mentoria) não revisa a tabela de Ajustes:
    // o ciclo é montado direto. Para mentoria a sub-aba Ajustes fica oculta,
    // e parar nela deixava a tela em branco, sem nenhum bloco.
    if (dados.tipoPerfil && dados.tipoPerfil !== 'autodidata') ajustarBlocos();

    salvarEstado();

    if (typeof aplicarVisibilidadePerfil === 'function') aplicarVisibilidadePerfil();
    if (typeof atualizarPaineisCiclo === 'function') atualizarPaineisCiclo();
}

// ── Visibilidade por perfil ─────────────────────────────────────────────────

function aplicarVisibilidadePerfil() {
    const perfil = tipoPerfil || 'autodidata';
    document.querySelectorAll('[data-perfil-oculto]').forEach(el => {
        const ocultos = el.dataset.perfilOculto.split(',');
        el.style.display = ocultos.includes(perfil) ? 'none' : '';
    });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function nivelParaPeso(nivel) {
    switch (nivel) {
        case 'pouco': return 3;
        case 'medio': return 5;
        case 'muito': return 8;
        default: return 5;
    }
}

function pesoParaNivel(peso) {
    if (!peso || peso <= 3) return 'pouco';
    if (peso <= 6) return 'medio';
    return 'muito';
}
