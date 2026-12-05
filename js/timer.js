// ── T3: Cronômetro baseado em timestamp (elimina drift e throttling) ─────────
// O setInterval(1s) serve APENAS para renderizar. O tempo real é calculado
// por Date.now(), imune a throttling de abas em segundo plano.
// Estado persistido em localStorage para sobreviver a refresh.

const TIMER_STATE_KEY = 'cicloTimerState';

function _lerTimerState() {
    try { return JSON.parse(localStorage.getItem(TIMER_STATE_KEY)) || null; }
    catch { return null; }
}

// Persiste também a sessão PAUSADA: antes, pausar zerava cronometroRodando
// antes de salvar, o que apagava a chave — quem pausasse e recarregasse a
// página perdia todo o tempo estudado. A chave só é removida no reset/fim.
function _salvarTimerState() {
    if (_timerInicioEm === 0) {
        localStorage.removeItem(TIMER_STATE_KEY);
        return;
    }
    localStorage.setItem(TIMER_STATE_KEY, JSON.stringify({
        inicioEm: _timerInicioEm,
        pausasAcumuladas: _timerPausasAcumuladas,
        pausaInicioEm: _timerPausaInicioEm || 0,
        rodando: !!cronometroRodando,
        modo: modoCronometro ? 'cronometro' : 'timer',
        tempoTotal: tempoTotal,
        blocoId: _timerBlocoId || null
    }));
}

let _timerInicioEm = 0;
let _timerPausaInicioEm = 0;
let _timerPausasAcumuladas = 0;
// Bloco ao qual o cronômetro está ligado ("Estudar agora"). Sem bloco, o
// cronômetro é avulso, como antes.
let _timerBlocoId = null;
// Último bloco cujo tempo terminou: guarda os minutos até a conclusão.
let _blocoTempoEncerrado = null;

// Minutos estudados no bloco, se o cronômetro estava ligado a ele; null se não.
function minutosCronometroDoBloco(blocoId) {
    if (!blocoId) return null;
    if (_timerBlocoId === blocoId && _timerInicioEm > 0) {
        return Math.max(1, Math.round(_calcDecorrido() / 60));
    }
    if (_blocoTempoEncerrado && _blocoTempoEncerrado.blocoId === blocoId) {
        return _blocoTempoEncerrado.minutos;
    }
    return null;
}

// Depois de concluir o bloco, o cronômetro ligado a ele é zerado.
function encerrarCronometroDoBloco(blocoId) {
    if (_blocoTempoEncerrado && _blocoTempoEncerrado.blocoId === blocoId) _blocoTempoEncerrado = null;
    if (_timerBlocoId === blocoId) resetarTempo();
}

// "Estudar agora": cronômetro em modo timer com a duração do bloco.
function iniciarCronometroBloco(indice) {
    const bloco = blocosAtivos && blocosAtivos[indice];
    if (!bloco || bloco.concluido) return;
    if (typeof garantirIdsBlocos === 'function') garantirIdsBlocos(blocosAtivos);

    if (_timerBlocoId === bloco.id && _timerInicioEm > 0) {
        // Já é o bloco em andamento: só garante que está rodando.
        if (!cronometroRodando) iniciarPausarTempo();
    } else {
        if (_timerInicioEm > 0 && !confirm('Já há um cronômetro em andamento. Começar o deste bloco do zero?')) return;
        resetarTempo();
        const minutos = bloco.duracaoEspecifica || configuracoes.duracaoBloco || 60;
        modoCronometro = false;
        tempoTotal = minutos * 60;
        document.getElementById('tipoTempo').value = 'timer';
        document.getElementById('timerConfig').style.display = 'block';
        document.getElementById('timerHoras').value = Math.floor(minutos / 60);
        document.getElementById('timerMinutos').value = minutos % 60;
        _timerBlocoId = bloco.id;
        iniciarPausarTempo();
    }
    _atualizarRotuloBlocoTimer();
    document.getElementById('tempoControle')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function _atualizarRotuloBlocoTimer() {
    const el = document.getElementById('timerBlocoAtual');
    if (!el) return;
    const bloco = _timerBlocoId && (blocosAtivos || []).find(b => b.id === _timerBlocoId);
    el.textContent = bloco ? `Estudando: ${bloco.nome || bloco.legenda}` : '';
    el.style.display = bloco ? 'block' : 'none';
}

function inicializarControlesTempo() {
    document.getElementById('tempoControle').style.display = 'block';
    _tentarResumir();
}

function _tentarResumir() {
    // exibirCicloVisual roda a cada merge/drag/conclusão e chama esta função.
    // Sem esta guarda, cada re-render criava um setInterval novo sem limpar o
    // anterior — os vazados continuavam reescrevendo o display depois de
    // pausar ou encerrar.
    if (cronometroRodando) return;

    const st = _lerTimerState();
    if (!st || !st.inicioEm) return;

    _timerInicioEm = st.inicioEm;
    _timerPausasAcumuladas = st.pausasAcumuladas || 0;
    _timerPausaInicioEm = st.pausaInicioEm || 0;
    _timerBlocoId = st.blocoId || null;
    _atualizarRotuloBlocoTimer();
    modoCronometro = st.modo === 'cronometro';
    if (!modoCronometro) tempoTotal = st.tempoTotal || 0;

    document.getElementById('tipoTempo').value = modoCronometro ? 'cronometro' : 'timer';
    document.getElementById('timerConfig').style.display = modoCronometro ? 'none' : 'block';

    // Sessão salva como pausada: restaura o tempo na tela sem voltar a contar.
    if (st.rodando === false) {
        if (!_timerPausaInicioEm) _timerPausaInicioEm = Date.now();
        cronometroRodando = false;
        document.getElementById('iniciarPausar').textContent = 'Retomar';
        _renderTick();
        return;
    }

    const decorrido = _calcDecorrido();
    if (!modoCronometro && decorrido >= tempoTotal) {
        _dispararFim();
        return;
    }

    clearInterval(cronometroInterval);
    cronometroRodando = true;
    cronometroInterval = setInterval(_renderTick, 1000);
    document.getElementById('iniciarPausar').textContent = 'Pausar';
    _renderTick();
}

function alternarModoTempo() {
    modoCronometro = document.getElementById('tipoTempo').value === 'cronometro';
    document.getElementById('timerConfig').style.display = modoCronometro ? 'none' : 'block';
    resetarTempo();
}

function iniciarPausarTempo() {
    if (cronometroRodando) {
        // Pausar
        clearInterval(cronometroInterval);
        _timerPausaInicioEm = Date.now();
        document.getElementById('iniciarPausar').textContent = 'Retomar';
        cronometroRodando = false;
        _salvarTimerState();
        return;
    }

    // Iniciar / Retomar
    if (_timerInicioEm === 0) {
        // Primeiro início
        if (!modoCronometro) {
            const horas = parseInt(document.getElementById('timerHoras').value) || 0;
            const minutos = parseInt(document.getElementById('timerMinutos').value) || 0;
            tempoTotal = (horas * 3600) + (minutos * 60);
            if (tempoTotal <= 0 && !_timerBlocoId) {
                alert('Defina um tempo válido para o timer.');
                return;
            }
        }
        _timerInicioEm = Date.now();
        _timerPausasAcumuladas = 0;
    } else if (_timerPausaInicioEm > 0) {
        // Retomando de pausa
        _timerPausasAcumuladas += Date.now() - _timerPausaInicioEm;
        _timerPausaInicioEm = 0;
    }

    clearInterval(cronometroInterval);
    cronometroRodando = true;
    cronometroInterval = setInterval(_renderTick, 1000);
    document.getElementById('iniciarPausar').textContent = 'Pausar';
    _salvarTimerState();
}

function _calcDecorrido() {
    if (_timerInicioEm === 0) return 0;
    const agora = cronometroRodando ? Date.now() : (_timerPausaInicioEm || Date.now());
    return Math.floor((agora - _timerInicioEm - _timerPausasAcumuladas) / 1000);
}

function _renderTick() {
    const decorrido = _calcDecorrido();

    if (modoCronometro) {
        tempoDecorrido = decorrido;
    } else {
        tempoDecorrido = Math.max(0, tempoTotal - decorrido);
        if (tempoDecorrido <= 0) {
            _dispararFim();
            return;
        }
    }
    atualizarExibicaoTempo();
}

function _dispararFim() {
    // Tempo do bloco esgotado: guarda os minutos e abre a conclusão dele.
    const blocoId = _timerBlocoId;
    if (blocoId) _blocoTempoEncerrado = { blocoId, minutos: Math.max(1, Math.round(_calcDecorrido() / 60)) };
    _timerBlocoId = null;
    _atualizarRotuloBlocoTimer();
    clearInterval(cronometroInterval);
    cronometroRodando = false;
    tempoDecorrido = 0;
    _timerInicioEm = 0;
    _timerPausasAcumuladas = 0;
    _timerPausaInicioEm = 0;
    localStorage.removeItem(TIMER_STATE_KEY);
    document.getElementById('iniciarPausar').textContent = 'Iniciar';
    atualizarExibicaoTempo();

    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Ciclo de Estudos', { body: blocoId ? 'Tempo do bloco encerrado.' : 'Tempo esgotado!' });
    }
    const idx = blocoId ? (blocosAtivos || []).findIndex(b => b.id === blocoId && !b.concluido) : -1;
    if (idx >= 0 && typeof iniciarFluxoConclusao === 'function') {
        iniciarFluxoConclusao(idx);
    } else {
        alert('Tempo esgotado!');
    }
}

function atualizarExibicaoTempo() {
    const tempo = modoCronometro ? tempoDecorrido : Math.max(0, tempoDecorrido);
    const horas = Math.floor(tempo / 3600);
    const minutos = Math.floor((tempo % 3600) / 60);
    const segundos = tempo % 60;
    document.getElementById('tempo').textContent =
        `${horas.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
}

function resetarTempo() {
    _timerBlocoId = null;
    _atualizarRotuloBlocoTimer();
    clearInterval(cronometroInterval);
    cronometroRodando = false;
    tempoDecorrido = 0;
    _timerInicioEm = 0;
    _timerPausasAcumuladas = 0;
    _timerPausaInicioEm = 0;
    localStorage.removeItem(TIMER_STATE_KEY);
    document.getElementById('iniciarPausar').textContent = 'Iniciar';
    atualizarExibicaoTempo();
}

// Ao voltar de aba em segundo plano: re-renderizar imediatamente
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && cronometroRodando) {
        _renderTick();
    }
});

// Pedir permissão de notificação de forma não intrusiva (apenas quando o
// aluno iniciar o primeiro bloco — chamado em iniciarPausarTempo):
if ('Notification' in window && Notification.permission === 'default') {
    document.getElementById('iniciarPausar')?.addEventListener('click', function _pedirPermissao() {
        Notification.requestPermission();
        this.removeEventListener('click', _pedirPermissao);
    }, { once: true });
}
