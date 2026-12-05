// Testes do histórico de estudo (fase 9)
//   _validarConclusao, _montarRegistroEstudo (questoes.js)
//   _inicioDaSemana, _resumoSemana, _agruparEstudosPorCiclo (desempenho.js)
//   cronômetro ligado ao bloco (timer.js) e guardas de regressão
// Executar: node tests/estudos.test.js

const fs = require('fs');
const vm = require('vm');
const path = require('path');

function extrairBloco(codigo, nomeFuncao) {
    const pos = codigo.indexOf('function ' + nomeFuncao + '(');
    if (pos === -1) throw new Error('Funcao nao encontrada: ' + nomeFuncao);
    let depth = 0, i = pos, started = false;
    while (i < codigo.length) {
        if (codigo[i] === '{') { depth++; started = true; }
        else if (codigo[i] === '}') { depth--; if (started && depth === 0) return codigo.slice(pos, i + 1); }
        i++;
    }
    throw new Error('Bloco nao fechado: ' + nomeFuncao);
}
const raiz = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');

const questoesCode = ler('js/questoes.js');
const desempenhoCode = ler('js/desempenho.js');
const timerCode = ler('js/timer.js');

global.gerarUUID = () => 'uuid-gerado';
vm.runInThisContext(extrairBloco(questoesCode, '_validarConclusao'));
vm.runInThisContext(extrairBloco(questoesCode, '_montarRegistroEstudo'));
vm.runInThisContext(extrairBloco(desempenhoCode, '_inicioDaSemana'));
vm.runInThisContext(extrairBloco(desempenhoCode, '_resumoSemana'));
vm.runInThisContext(extrairBloco(desempenhoCode, '_agruparEstudosPorCiclo'));
vm.runInThisContext(extrairBloco(desempenhoCode, '_formatarHoras'));

let passed = 0, failed = 0;
function assert(cond, msg) {
    if (cond) { passed++; console.log('  ✓ ' + msg); }
    else { failed++; console.error('  ✗ ' + msg); }
}

// ── _validarConclusao ────────────────────────────────────────────────────────
console.log('\n_validarConclusao:');

assert(_validarConclusao('', '', '').erro, 'sem assunto: erro');
assert(_validarConclusao('   ', '5', '3').erro, 'assunto so com espacos: erro');
let v = _validarConclusao(' Crase ', '', '');
assert(v.assunto === 'Crase' && v.questoes === null, 'questoes em branco: conclui sem questoes');
v = _validarConclusao('Crase', '0', '0');
assert(!v.erro && v.questoes === null, 'zero e zero: conclui sem questoes');
v = _validarConclusao('Crase', '20', '15');
assert(v.questoes && v.questoes.feitas === 20 && v.questoes.corretas === 15, 'questoes validas');
assert(_validarConclusao('Crase', '10', '12').erro, 'certas maior que feitas: erro');
assert(_validarConclusao('Crase', '', '5').erro, 'certas sem feitas: erro');
assert(_validarConclusao('Crase', '-3', '').erro, 'negativo: erro');

// ── _montarRegistroEstudo ────────────────────────────────────────────────────
console.log('\n_montarRegistroEstudo:');

const bloco = { id: 'b3-POR', legenda: 'POR', nome: 'Portugues', assunto: 'Crase' };
let r = _montarRegistroEstudo(bloco, { feitas: 10, corretas: 7 }, {
    ciclo: 4, planoId: 'p1', minutosCronometro: 47.6, duracaoPlanejada: 60,
    itemIds: ['i1', 'i2'], clientEventId: 'ev-1', agora: '2026-12-01T10:00:00.000Z'
});
assert(r.client_event_id === 'ev-1', 'reaproveita o client_event_id do evento bloco_concluido');
assert(r.minutos === 48 && r.minutos_estimado === false, 'com cronometro: minutos reais arredondados');
assert(r.ciclo === 4 && r.plano_id === 'p1' && r.bloco_id === 'b3-POR', 'ciclo, plano e bloco');
assert(r.legenda === 'POR' && r.materia === 'Portugues' && r.assunto === 'Crase', 'materia e assunto');
assert(r.questoes_feitas === 10 && r.questoes_corretas === 7, 'questoes');
assert(r.item_ids.length === 2, 'itens do edital');
assert(r.concluido_em === '2026-12-01T10:00:00.000Z', 'data de conclusao');

r = _montarRegistroEstudo(bloco, null, { duracaoPlanejada: 50 });
assert(r.minutos === 50 && r.minutos_estimado === true, 'sem cronometro: duracao planejada, estimada');
assert(r.questoes_feitas === null && r.questoes_corretas === null, 'sem questoes: nulos');
assert(r.item_ids === null, 'sem itens: nulo');
assert(r.client_event_id === 'uuid-gerado', 'sem evento: gera id proprio');
assert(r.ciclo === null, 'ciclo desconhecido: nulo');

r = _montarRegistroEstudo(bloco, null, { minutosCronometro: 0, duracaoPlanejada: 30 });
assert(r.minutos === 30 && r.minutos_estimado === true, 'cronometro zerado conta como sem cronometro');

// ── Semana ───────────────────────────────────────────────────────────────────
console.log('\n_inicioDaSemana / _resumoSemana:');

// Quarta-feira 2026-12-02 15:00 (local)
const quarta = new Date(2026, 11, 2, 15, 0, 0);
const seg = _inicioDaSemana(quarta);
assert(seg.getDay() === 1 && seg.getDate() === 30 && seg.getHours() === 0, 'semana comeca na segunda 00:00');
const domingo = new Date(2026, 11, 6, 23, 0, 0);
assert(_inicioDaSemana(domingo).getDate() === 30, 'domingo pertence a semana que comecou na segunda');

const iso = d => d.toISOString();
const estudos = [
    { concluido_em: iso(new Date(2026, 11, 1, 9, 0)), minutos: 50, minutos_estimado: false },
    { concluido_em: iso(new Date(2026, 11, 2, 9, 0)), minutos: 60, minutos_estimado: true },
    { concluido_em: iso(new Date(2026, 10, 29, 9, 0)), minutos: 90, minutos_estimado: false },
    { concluido_em: iso(new Date(2026, 11, 3, 9, 0)), minutos: 40, minutos_estimado: false }
];
const sem = _resumoSemana(estudos, quarta);
assert(sem.blocos === 2, `conta so os blocos da semana ate agora (obteve ${sem.blocos})`);
assert(sem.minutos === 110 && sem.minutosReais === 50, 'soma minutos e separa os do cronometro');
assert(_resumoSemana(null, quarta).blocos === 0, 'sem historico: zero');

// ── Ciclos ───────────────────────────────────────────────────────────────────
console.log('\n_agruparEstudosPorCiclo:');

const hist = [
    { ciclo: 1, minutos: 60, questoes_feitas: 10, questoes_corretas: 8, concluido_em: '2026-10-01T10:00:00Z' },
    { ciclo: 2, minutos: 30, questoes_feitas: 0, questoes_corretas: 0, concluido_em: '2026-11-01T10:00:00Z' },
    { ciclo: 2, minutos: 30, questoes_feitas: 5, questoes_corretas: 5, concluido_em: '2026-11-03T10:00:00Z' },
    { ciclo: null, minutos: null, questoes_feitas: null, questoes_corretas: null, concluido_em: '2026-07-01T10:00:00Z' }
];
const g = _agruparEstudosPorCiclo(hist);
assert(g.length === 3, 'tres grupos');
assert(g[0].ciclo === 2 && g[1].ciclo === 1 && g[2].ciclo === 'legado', 'mais recente primeiro, legado por ultimo');
assert(g[0].blocos === 2 && g[0].minutos === 60 && g[0].feitas === 5, 'totais do ciclo 2');
assert(g[0].de === '2026-11-01T10:00:00Z' && g[0].ate === '2026-11-03T10:00:00Z', 'periodo do ciclo');
assert(g[2].blocos === 1 && g[2].minutos === 0, 'legado sem minutos nao quebra');
assert(_agruparEstudosPorCiclo([]).length === 0, 'vazio');

assert(_formatarHoras(45) === '45 min' && _formatarHoras(120) === '2 h' && _formatarHoras(135) === '2 h 15 min', 'formato de horas');

// ── Cronômetro ligado ao bloco ───────────────────────────────────────────────
console.log('\nCronometro do bloco:');

global.cronometroRodando = false;
global.tempoTotal = 0;
vm.runInThisContext('var _timerInicioEm = 0, _timerPausaInicioEm = 0, _timerPausasAcumuladas = 0, _timerBlocoId = null, _blocoTempoEncerrado = null;');
vm.runInThisContext(extrairBloco(timerCode, '_calcDecorrido'));
vm.runInThisContext(extrairBloco(timerCode, 'minutosCronometroDoBloco'));

assert(minutosCronometroDoBloco('b1') === null, 'sem cronometro: null');
vm.runInThisContext('_timerBlocoId = "b1"; _timerInicioEm = Date.now() - 25 * 60 * 1000; cronometroRodando = true;');
assert(minutosCronometroDoBloco('b1') === 25, 'cronometro do bloco: minutos decorridos');
assert(minutosCronometroDoBloco('b2') === null, 'outro bloco: null');
vm.runInThisContext('_timerBlocoId = "b1"; _timerInicioEm = Date.now() - 20 * 1000;');
assert(minutosCronometroDoBloco('b1') === 1, 'menos de 1 minuto conta como 1');
vm.runInThisContext('_timerBlocoId = null; _timerInicioEm = 0; cronometroRodando = false; _blocoTempoEncerrado = { blocoId: "b5", minutos: 50 };');
assert(minutosCronometroDoBloco('b5') === 50, 'tempo encerrado guardado ate a conclusao');

assert(timerCode.includes('blocoId: _timerBlocoId'), 'estado persistido inclui o bloco (sobrevive a recarga)');

// ── Guardas de regressão ─────────────────────────────────────────────────────
console.log('\nGuardas de regressao:');

const index = ler('index.html');
['modalConcluiuEstudo', 'modalQuestoes"', 'modalRegistrarQuestoes', 'btnSimConcluiu', 'btnSalvarQuestoes'].forEach(id => {
    assert(!index.includes(id), `modal antigo removido: ${id.replace('"', '')}`);
});
assert(index.includes('id="chkTerminouAssunto"') && index.includes('id="concluirBlocoErro"'), 'modal unico de conclusao presente');
assert(/function finalizarConclusao[\s\S]*registrarEstudo\(_montarRegistroEstudo/.test(questoesCode),
    'finalizarConclusao grava o historico');
const sync = ler('js/sync-engine.js');
assert(sync.includes("from('estudos')") && sync.includes("onConflict: 'user_id,client_event_id'"),
    'fila de estudos envia com idempotencia');
assert(/function registrarEstudo[\s\S]{0,200}_modoVisualizacaoAluno/.test(sync), 'modo visualizacao nao grava historico');
const edital = ler('js/edital.js');
assert(edital.includes('ciclo_visto: dados.ciclo_visto') && edital.includes('ciclo_visto: row.ciclo_visto'),
    'ciclos da revisao sao gravados e carregados');
assert(!/select onchange="atualizarRevisoes/.test(ler('js/revisao.js')), 'seletor 0-10 de revisoes removido');
assert(ler('js/lgpd.js').includes("'estudos'"), 'LGPD inclui o historico');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
