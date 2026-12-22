# Plano para a assistente inteligente da Erva Doce

## Objetivo do atendimento

Ajudar o cliente a sair de um pedido em linguagem natural com um próximo passo claro na loja. Esse passo pode ser encontrar um produto, comparar opções, saber onde procurar ou pedir ajuda a uma vendedora. O resultado esperado é uma decisão de compra mais fácil e um encaminhamento mais útil quando o autoatendimento não resolve.

A primeira versão conversacional deve fazer bem quatro coisas:

| O que o cliente precisa | O que a assistente faz |
| --- | --- |
| Encontrar um item | Busca pelo nome, marca ou termo equivalente e mostra os resultados cadastrados. |
| Escolher sem saber o nome do item | Entende a finalidade e as preferências já mencionadas. Faz uma pergunta curta se a resposta puder mudar as opções. |
| Distinguir opções parecidas | Compara atributos confirmados, como formato, embalagem e ingredientes cadastrados, e explica por que cada opção apareceu. |
| Continuar o atendimento na loja | Mostra a localização cadastrada ou encaminha à equipe. Oferece um resumo visível do pedido para o cliente mostrar à vendedora. |

A localização depende do cadastro da unidade. Estoque e preço entram nas respostas quando houver uma fonte validada, com unidade e atualização conhecidas. Sugestões de combinação e alternativas a itens indisponíveis podem entrar depois que os atributos e as regras de disponibilidade estiverem validados.

## Como deve ser a conversa

- O cliente pode começar com um nome, uma intenção ou vários critérios de uma vez. A tela oferece texto livre e opções tocáveis.
- A assistente aproveita a informação já dada. Se houver dados suficientes, exibe produtos. Se faltar um critério que realmente ajude, faz uma pergunta curta com respostas sugeridas.
- Ajustes como “só em cápsulas”, “qual a diferença?” e “onde fica a primeira opção?” se referem ao pedido ou à lista atual. Um novo assunto troca o foco da sessão. A interface mostra os filtros em uso para que o cliente possa retirá-los.
- Se não houver correspondência, a assistente explica qual critério conseguiu aplicar e sugere um próximo passo. Restrições importantes são preservadas. Dúvidas sobre alergia, dosagem, contraindicações ou uso terapêutico são encaminhadas à equipe ou a um profissional adequado, conforme o caso.
- O resumo para a vendedora fica na tela e pode incluir pedido, preferências e produtos vistos. A sessão é limpa ao reiniciar ou após o período de ociosidade do quiosque.

**Exemplo de atendimento**

| Cliente | Comportamento esperado |
| --- | --- |
| “Quero algo para colocar no iogurte.” | Reconhece a finalidade. Mostra opções se o catálogo tiver essa característica cadastrada ou pergunta “Você prefere algo crocante ou uma opção de sabor mais neutro?” se essa distinção estiver disponível. |
| “Crocante, sem açúcar adicionado.” | Aplica a preferência e a restrição. Mostra apenas produtos com a informação confirmada ou informa que o catálogo não permite confirmar. |
| “Qual a diferença entre os dois?” | Compara os dois itens em exibição usando dados cadastrados. |
| “Onde encontro o primeiro?” | Mostra a localização cadastrada ou indica que a equipe pode ajudar. |

O exemplo descreve o comportamento desejado. Os itens e atributos da demonstração precisam sustentar cada resposta na prática.

## Ambientes de demonstração e de loja

| Ambiente | Onde a aplicação e o interpretador rodam | Tela de atendimento |
| --- | --- | --- |
| MVP para apresentação à liderança | Mac de desenvolvimento, com a amostra atual de 26 produtos. Um modelo local pode ser testado no Mac se fizer parte da demonstração. | iPad na mesma rede local. |
| Operação na loja após aprovação | Servidor Windows da empresa. O serviço da assistente, o catálogo sincronizado, as imagens locais e, se aprovado, o modelo local ficam no servidor. | Tablet ou totem, conforme o equipamento escolhido, acessando a aplicação pela rede da loja. |

O funcionamento durante uma queda de internet depende de a rede interna da loja continuar ativa e alcançar o servidor Windows. Para atender nesse cenário, a interpretação, a página, as imagens e a última cópia válida do catálogo precisam estar acessíveis na rede interna. A integração consulta o CISS Poder quando disponível e preserva o último catálogo válido em caso de falha, sem apresentar estoque antigo como confirmado. Se a rede interna ou o servidor ficar indisponível, os terminais dependeriam de uma solução offline própria, que não faz parte da primeira implantação. A voz deve ter sua operação offline avaliada separadamente, pois a transcrição do navegador pode depender de serviços externos.

Antes de escolher um modelo para a loja, validar no Windows real os recursos disponíveis, a latência em português, o número de terminais atendidos simultaneamente e a margem de capacidade para os serviços que já rodam no servidor. Um teste no Mac serve para avaliar a conversa no MVP. A implantação exige medir o desempenho no Windows e conferir o acesso dos terminais pela rede interna, com HTTPS confiável.

## Como implementar

1. O terminal envia o texto e o contexto transitório da sessão a um serviço da assistente. Toque, teclado e, futuramente, voz usam a mesma lógica de interpretação.
2. O serviço identifica a intenção e devolve uma ação estruturada, como buscar, refinar, comparar, localizar, perguntar ou encaminhar. A ação contém os filtros reconhecidos, a referência a produtos já exibidos e, quando necessário, a pergunta de esclarecimento.
3. A aplicação valida a ação e consulta o catálogo. Nome, localização, ingredientes, preço e disponibilidade só são apresentados a partir de campos confirmados. A interface monta os cartões e explica a escolha com base nos resultados da consulta.
4. As regras atuais continuam disponíveis para navegação, busca direta e situações em que o interpretador falha. Se houver um modelo, ele pode interpretar linguagem e ajudar a formular a pergunta, dentro das ações aceitas. O serviço aplica as regras, controla o acesso aos dados e decide o que pode aparecer.

O catálogo inicial é a amostra atual de 26 produtos. Um conjunto local de dados conhecidos, com campos explicitamente ausentes, é suficiente para validar a conversa. A integração com o CISS Poder pode entrar depois como fonte de dados do catálogo. A voz pode entrar depois como outro meio de fornecer texto.

## Modelo local ou API

**Decisão inicial.** Não fixar um fornecedor nem exigir um modelo local para começar. Construir o fluxo conversacional e a avaliação com as regras existentes como referência. Depois, comparar um candidato local e um candidato por API usando os mesmos pedidos em português, o mesmo catálogo e as mesmas ações.

| Opção | Quando faz sentido | O que medir no piloto |
| --- | --- | --- |
| Regras e busca estruturada | Consultas frequentes, comandos conhecidos, e operação de contingência. | Qualidade em paráfrases, refinamentos e pedidos que trazem vários critérios. |
| Modelo por API no servidor | Avaliar compreensão de linguagem aberta com pouco trabalho de infraestrutura. | Acerto, tempo de resposta, custo por atendimento, política de tratamento de dados e dependência de internet. |
| Modelo local no Mac (MVP) ou no Windows (loja) | Privacidade operacional ou necessidade de interpretar pedidos mesmo sem internet. O tablet ou totem continua sendo a interface na loja. | Qualidade em português, memória e capacidade do equipamento, tempo de resposta, concorrência e manutenção. |

A comparação deve usar saídas estruturadas e medir o resultado do atendimento, inclusive a capacidade de reconhecer quando faltam dados. A opção escolhida precisa melhorar a interpretação frente às regras sem piorar a resposta em casos simples. Se os resultados forem próximos, priorizar a solução mais simples de operar. O fallback por regras deve continuar funcionando em caso de demora, falha ou perda de conexão com o modelo. Em avaliações por API, enviar apenas o texto e o contexto necessários, com credenciais no servidor. Nos indicadores, registrar tipos de ação e resultados agregados, sem histórico permanente de fala ou texto livre.

## Sequência de entrega

| Fase | Entrega | Critério para avançar |
| --- | --- | --- |
| 1. Definir o atendimento | Matriz de intenções, atributos confirmados dos 26 itens e conjunto de diálogos esperados em português. | Cada caso tem uma ação esperada e uma fonte para os dados exibidos. |
| 2. Protótipo conversacional por texto | Campo livre, filtros visíveis, referências aos resultados anteriores, uma pergunta quando útil e resumo para a vendedora. | Demonstrar um pedido completo, um refinamento, uma comparação e um encaminhamento sem reiniciar o fluxo. |
| 3. Comparar os interpretadores | Rodar os mesmos diálogos com regras, um modelo local e uma API, conforme acesso e equipamento. | Selecionar pela qualidade no catálogo e pela viabilidade na loja. |
| 4. Piloto em tablet ou totem | Verificar interação por toque, tempo de resposta, privacidade de sessão e transferência para a equipe. | A loja consegue usar o fluxo e identificar os casos que mais precisam de revisão. |
| 5. Integrar dependências | Ligar o CISS Poder após mapear o banco. Retomar voz quando houver janela de teste no iPad. | Conferir os dados da unidade e validar se a fala transcrita aciona as mesmas ações do texto. |

### Estado do MVP

A tela “Já sei o que procuro” agora aceita pedidos por texto com critérios cadastrados, refinamentos da consulta anterior e referências à lista. Exibe filtros removíveis, comparação de duas opções, detalhes da opção selecionada e resumo para encaminhar à equipe. A interpretação usa as regras do projeto. A verificação em iPad e a avaliação com diálogos mais variados seguem pendentes.

### Avaliação inicial

Montar cerca de 40 diálogos com variações de frase, pedidos com vários critérios, referências à lista, troca de assunto, ausência de produto, campos faltantes e situações que exigem ajuda humana. Guardar parte deles para a comparação final dos candidatos.

Metas iniciais para calibrar no piloto: pelo menos 90% de decisões corretas nos pedidos cobertos pelo catálogo, nenhuma alegação de produto, preço ou estoque inventado nos casos de teste e tempo de resposta de até três segundos em 95% das consultas de texto. Medir também quantos atendimentos chegam a um produto, exigem esclarecimento ou passam à equipe. Rever as metas com a equipe após observar o uso.

**Primeira entrega que independe do CISS e da voz:** montar os diálogos e os atributos da amostra e demonstrar uma busca conversacional por texto com refinamento, comparação e encaminhamento. Essa entrega torna possível decidir sobre o modelo olhando para o atendimento real que se quer oferecer.

## Próxima implementação aprovada em 21/12/2026 — busca e escolha guiada

1. Usar o mesmo interpretador para texto e voz, inclusive em “Como posso te ajudar?”. Extrair produto, orçamento, ocasião e preferências. Manter os atalhos de busca direta e guiada. Sugerir correção para “aveai” e testar “aveia até 20 reais” e “algo doce sem açúcar para o lanche”.
2. Manter contexto apenas durante o atendimento. Exibir critérios removíveis, distinguir nova busca de refinamento e limpar ao recomeçar ou expirar. Testar “aveia” → “sem glúten” → “só os de até vinte”.
3. Resolver “tem em pacote menor?” e “qual desses é mais barato?” entre resultados compatíveis. Diferenciar preço total e por unidade. Quando faltar informação, pedir uma confirmação curta. Nunca retirar restrições automaticamente.
4. Limitar o caminho típico a 3–4 respostas. Pular perguntas redundantes, priorizar as que melhor dividem o conjunto e apresentar até três sugestões distintas com justificativa e opção de ver mais. Medir etapas, buscas vazias e tempo de resposta com o catálogo real.
5. Avaliar IA opcional apenas para interpretar intenção. Validar tudo com o CISS, exigir atributos explícitos para restrições alimentares e orientar confirmação no rótulo. Preservar funcionamento por regras sem IA.
