# Assistente de Compras Erva Doce

Aplicação web para atendimento em tablet ou totem. A experiência com o mascote Plim Plim abre com `?home=mascote`.

## Arquivos principais

- `Assistente_Erva_Doce.html` reúne a interface, a busca, a escolha guiada e a navegação por voz.
- `plim-plim/` contém a arte, as animações, os áudios e o ícone do mascote.
- `cliente.js`, `ponte.py` e `servidor_https.py` dão suporte ao acesso ao catálogo e à execução local. Consulte `doc API/INTEGRACAO_ASSISTENTE.md` para alterações na integração.
- `PLANO_ASSISTENTE_INTELIGENTE.md` e `PLANO_DESENVOLVIMENTO.md` registram decisões e propostas.

## Convenções

- Use português do Brasil na interface.
- Mantenha a página do atendimento sem rolagem geral. Use a rolagem interna para listas que excedam o espaço disponível.
- Preserve a identidade visual do Plim Plim e as transições existentes ao alterar outras partes da interface.
- Use o catálogo do CISS como fonte de produtos, preços e disponibilidade. Preserve as preferências explícitas do cliente durante a busca e o refinamento.

## Execução e verificação

- No Mac, use `Iniciar_Plim_Plim.command` para iniciar o ambiente local. Confirme o IP e a porta antes de compartilhar o endereço com o iPad.
- Para testar o microfone no iPad, abra a página por HTTPS.
- Execute `node --test tests/voice-search.test.cjs` após alterações de busca, árvore de decisões ou voz.
