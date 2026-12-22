# Assistente de compras — plano de desenvolvimento

Atualizado em 14/12/2026.

## Situação atual

- Protótipo HTML para quiosque no iPad, com personagem animada, fluxo guiado e busca por texto.
- Catálogo demonstrativo mantido em 26 produtos: 11 de alimentação saudável, 8 a granel e 7 suplementos.
- Gestão de localização por produto, configuração importável/exportável e indicadores anônimos locais por dispositivo.
- A próxima fase de integração com sistemas reais fica pendente da validação da ideia com a liderança. Não ampliar o catálogo ativo antes dessa decisão.

- Fluxos por toque validados no iPad: os caminhos guiados testados exibem produtos ou encaminham para orientação sobre suplementação. A busca por texto em “Já sei o que procuro” funciona conforme esperado.
- A otimização da navegação por voz fica adiada até que seja possível retomar os testes no iPad.

## Arquitetura planejada

Banco do CISS Poder (consultas somente leitura) → serviço de integração no servidor → banco próprio da assistente → painel administrativo e terminais da loja (tablet ou totem).

| Dados | Fonte planejada |
| --- | --- |
| Cadastro, código interno, EAN, marca/categoria comercial | CISS, após verificar o esquema |
| Preço e estoque por unidade | CISS, conforme campos disponíveis e validados |
| Variações, imagens e descrições | CISS Poder, conforme disponibilidade. Dados de apresentação faltantes podem ser preenchidos no painel |
| Categoria de atendimento, finalidades, características e aprovação | Banco próprio da assistente |
| Localização física e disponibilidade na assistente por unidade | Banco próprio da assistente |
| Indicadores de utilização agregados por unidade | Banco próprio da assistente |

O banco do CISS Poder é a única fonte externa do cadastro em escala. A empresa tem acesso para consultas. Precisamos confirmar o motor, o esquema, os campos disponíveis e as regras de estoque por unidade. Usar o código interno estável como identificador e tratar EAN, variações, itens a granel e duplicidades conforme os dados encontrados. Preservar as edições específicas da assistente durante a sincronização.

## Etapas após aprovação

- [ ] 1. Mapear o banco CISS: motor, tabelas/views, chaves de produto, EAN, unidade, estoque e preço; usar acesso somente leitura.
- [ ] 2. Localizar os 26 produtos atuais no CISS Poder e validar código interno, EAN e variações. Separar itens sem correspondência, conflitos e campos faltantes para revisão.
- [ ] 3. Projetar banco próprio: produtos, vínculos externos, unidades, estoque/ preço por unidade, características, finalidades, localizações, status de publicação e histórico de sincronização.
- [ ] 4. Desenvolver painel centralizado: importação automática, busca/filtros/paginação, seleção múltipla, edição em massa com prévia, aprovação/ativação/desativação, localização por unidade, pendências de imagem/descrição e revisão de classificação. Preservar alterações manuais.
- [ ] 5. Implementar sincronização incremental e reconciliação periódica, com registro de falhas, última atualização e manutenção do último catálogo válido quando o CISS Poder estiver indisponível. Credenciais somente no servidor, fora do HTML.
- [ ] 6. Validar a integração usando os 26 produtos atuais. Conferir correspondência, estoque por unidade, dados de apresentação e edição em massa. Só então expandir o catálogo conforme aprovação.
- [ ] 7. Planejar a implantação piloto, com configuração por loja, acesso administrativo controlado, HTTPS, indicadores centralizados e rotina de atualização.

## Pesquisa por voz — protótipo implementado em 11/12/2026

- Primeira versão implementada no HTML: botão de microfone na busca direta, português brasileiro, captura curta acionada pelo toque e transcrição enviada à busca já existente. Exibir texto reconhecido e permitir editar/confirmar. Manter busca por teclado.
- Avaliar Web Speech API (SpeechRecognition/webkitSpeechRecognition) no Safari e no modo web app do iPad. Compatibilidade e reconhecimento em sessões repetidas precisam ser validados no dispositivo real. Preparar origem HTTPS confiável; o atual servidor HTTP com IP local pode impedir captura pelo navegador.
- Se o reconhecimento nativo do navegador não for suficientemente confiável, avaliar captura via MediaRecorder e transcrição em serviço no backend. Comparar custo, latência, privacidade e precisão, sem colocar credenciais no HTML.
- Não manter microfone aberto na tela inicial. Mostrar estado de escuta, permitir cancelar, finalizar por silêncio ou tempo limite e interromper ao sair da tela ou retornar por ociosidade. Não armazenar áudio nem texto livre nos indicadores. Se usar reconhecimento remoto, informar o processamento por serviço externo.
- Não transformar a primeira versão em aconselhamento por voz. Priorizar busca por nomes de produtos/ingredientes/marcas; perguntas em linguagem natural poderão ser avaliadas em fase futura.

Referências: https://webkit.org/blog/11648/new-webkit-features-in-safari-14-1/ ; https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition ; https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia

**Situação:** botão Falar/Cancelar, reconhecimento em pt-BR, limites de 25 segundos para iniciar o serviço e 15 segundos de escuta, transcrição editável, busca local e tratamento de erros implementados. Nenhum áudio ou texto livre é persistido pelo app. Pendente: validar microfone e sessões repetidas no Safari do iPad, inclusive modo web app e acesso por HTTPS.

**Correção de reconhecimento (11/12/2026):** tratamento de transcrições parciais e finais, espera pela autorização, tolerância a mudanças temporárias de visibilidade/foco, liberação da sessão sem interromper o resultado e mensagens específicas de falha com alternativa de ditado do teclado. Os 11 cenários simulados passaram (`node tests/voice-search.test.cjs`). A captura real continua dependente do motor de voz do Safari; testar no iPad antes de considerar a etapa concluída.

## Interpretação e navegação por voz — implementadas em 11/12/2026

- [x] Interpretar intenções localmente com sinônimos, comandos e contexto de tela, sem API de IA.
- [x] Exibir Falar em todas as etapas após a tela inicial e nos detalhes de produto, com feedback de escuta/interpretação/resultado. A captura exige toque e mantém o retorno por 30 segundos de ociosidade.
- [x] Responder por voz às opções guiadas (incluindo números e ordinais), combinar finalidade e preferência, buscar produtos a partir de frases naturais e refinar resultados anteriores (ex.: “creatina”, depois “só em cápsulas”).
- [x] Comandos: voltar, recomeçar, nova escolha, limpar busca, abrir produto por posição e consultar localização cadastrada. Não inferir localizações, estoque ou atributos de saúde. Pedidos ambíguos/restrições não confirmadas devem orientar nova escolha ou atendimento humano.
- [x] Usar exclusivamente catálogo atual e etiquetas confirmadas; manter os 26 itens, navegação por toque, transições e configuração de loja. Nenhum áudio ou transcrição livre é gravado no app.
- [x] Testes de regressão e integração por eventos simulados: 20 cenários passaram (`node tests/voice-search.test.cjs`).
- [ ] Validar funcionamento, layout e repetição de sessões no Safari do iPad real.
- [ ] Próxima etapa: síntese de voz opcional da assistente (perguntas/respostas faladas, controle de áudio e coordenação para não ouvir a própria voz).
- [ ] Planejar e prototipar a conversa por texto com os 26 itens atuais. Ver [Plano para a assistente inteligente](PLANO_ASSISTENTE_INTELIGENTE.md). A integração com o CISS Poder e a voz seguem em etapas próprias.
