import test from 'node:test';
import assert from 'node:assert';
import { CategoriaService } from '../src/service/CategoriaService.js';
import { CategoriaMapper } from '../src/mapper/CategoriaMapper.js';
import { CategoriaNaoEncontradaError } from '../src/service/CategoriaNaoEncontradaError.js';
import { RecursoNaoEncontradoError } from '../src/service/RecursoNaoEncontradoError.js';
import { RegraDeNegocioError } from '../src/service/RegraDeNegocioError.js';

// Logger simulado: guarda as chamadas para os testes conferirem nível e mensagem (critério 1 da C2).
function criarLoggerSimulado() {
  const registros = [];
  const registrar = (nivel) => (dados, mensagem) => registros.push({ nivel, dados, mensagem });
  return {
    registros,
    info: registrar('info'),
    warn: registrar('warn'),
    error: registrar('error'),
    debug: registrar('debug'),
  };
}

test('CategoriaService - Testes Unitários', async (t) => {

  // --- TESTES DE SUCESSO ---

  await t.test('Sucesso: criar salva a categoria, devolve o DTO e registra INFO', async () => {
    const logger = criarLoggerSimulado();
    let dadosSalvos = null;
    const mockRepository = {
      buscarPorNome: async () => null,
      criar: async (dados) => {
        dadosSalvos = dados;
        return { id: 1, ...dados };
      },
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), logger);

    const resultado = await service.criar({ nome: 'Iluminação' });

    assert.deepStrictEqual(dadosSalvos, { nome: 'Iluminação' });
    assert.strictEqual(resultado.id, 1);
    assert.strictEqual(resultado.nome, 'Iluminação');
    assert.strictEqual(logger.registros.length, 1);
    assert.strictEqual(logger.registros[0].nivel, 'info');
    assert.strictEqual(logger.registros[0].dados.categoriaId, 1);
  });

  await t.test('Sucesso: buscarPorId devolve a categoria existente', async () => {
    const mockRepository = {
      buscarPorId: async (id) => ({ id, nome: 'Trânsito' }),
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), criarLoggerSimulado());

    const resultado = await service.buscarPorId(2);

    assert.strictEqual(resultado.id, 2);
    assert.strictEqual(resultado.nome, 'Trânsito');
  });

  await t.test('Sucesso: atualizar altera o nome e registra INFO', async () => {
    const logger = criarLoggerSimulado();
    const mockRepository = {
      buscarPorId: async (id) => ({ id, nome: 'Lixo' }),
      buscarPorNome: async () => null,
      salvar: async (categoria) => categoria,
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), logger);

    const resultado = await service.atualizar(3, { nome: 'Coleta de lixo' });

    assert.strictEqual(resultado.nome, 'Coleta de lixo');
    assert.strictEqual(logger.registros.at(-1).nivel, 'info');
  });

  await t.test('Sucesso: remover exclui categoria sem ocorrências e registra INFO', async () => {
    const logger = criarLoggerSimulado();
    let idRemovido = null;
    const mockRepository = {
      buscarPorId: async (id) => ({ id, nome: 'Praças' }),
      contarOcorrencias: async () => 0,
      remover: async (id) => { idRemovido = id; },
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), logger);

    await service.remover(4);

    assert.strictEqual(idRemovido, 4);
    assert.strictEqual(logger.registros.at(-1).nivel, 'info');
  });

  // --- TESTES DE ERRO ---

  await t.test('Erro: nome duplicado lança RegraDeNegocioError (400), não salva e registra WARN', async () => {
    const logger = criarLoggerSimulado();
    let salvou = false;
    const mockRepository = {
      buscarPorNome: async () => ({ id: 1, nome: 'Iluminação' }),
      criar: async () => { salvou = true; },
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), logger);

    await assert.rejects(
      () => service.criar({ nome: 'Iluminação' }),
      (erro) => {
        assert.ok(erro instanceof RegraDeNegocioError);
        assert.match(erro.message, /já existe uma categoria/i);
        return true;
      }
    );
    assert.strictEqual(salvou, false);
    assert.strictEqual(logger.registros[0].nivel, 'warn');
  });

  await t.test('Erro: buscarPorId inexistente lança CategoriaNaoEncontradaError (404)', async () => {
    const mockRepository = {
      buscarPorId: async () => null,
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), criarLoggerSimulado());

    await assert.rejects(
      () => service.buscarPorId(999),
      (erro) => {
        assert.ok(erro instanceof CategoriaNaoEncontradaError);
        // É filha de RecursoNaoEncontradoError, que o ApiExceptionHandler traduz para 404.
        assert.ok(erro instanceof RecursoNaoEncontradoError);
        assert.match(erro.message, /999/);
        return true;
      }
    );
  });

  await t.test('Erro: atualizar categoria inexistente lança 404 e registra WARN', async () => {
    const logger = criarLoggerSimulado();
    const mockRepository = {
      buscarPorId: async () => null,
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), logger);

    await assert.rejects(() => service.atualizar(999, { nome: 'Qualquer' }), CategoriaNaoEncontradaError);
    assert.strictEqual(logger.registros[0].nivel, 'warn');
  });

  await t.test('Erro: remover categoria com ocorrências lança RegraDeNegocioError (400) e registra WARN', async () => {
    const logger = criarLoggerSimulado();
    let removeu = false;
    const mockRepository = {
      buscarPorId: async (id) => ({ id, nome: 'Iluminação' }),
      contarOcorrencias: async () => 2,
      remover: async () => { removeu = true; },
    };
    const service = new CategoriaService(mockRepository, new CategoriaMapper(), logger);

    await assert.rejects(() => service.remover(1), RegraDeNegocioError);
    assert.strictEqual(removeu, false);
    assert.strictEqual(logger.registros.at(-1).nivel, 'warn');
  });

});
