/** Conteúdo da Central de Ajuda (V03). As imagens e PDFs ficam em /public/ajuda. */
export type AjudaMidia = { src: string; caption: string };
export type AjudaPergunta = { t: string; b: string };
export type AjudaTopico = { id: string; g: string; t: string; b: string; q: AjudaPergunta[]; media: AjudaMidia[]; docs: AjudaMidia[] };

export const AJUDA_TOPICOS: AjudaTopico[] = [
  {
    "g": "Primeiros passos",
    "t": "Acesso ao sistema",
    "b": "Informe login e senha e entre no iLoca. Caso não tenha acesso, solicite ao administrador a criação ou ativação do usuário.",
    "q": [
      {
        "t": "Como entrar no iLoca?",
        "b": "Informe o login e a senha fornecidos pelo administrador. Se não conseguir entrar, confirme os dados e solicite a conferência da situação do usuário. As permissões definem quais módulos ficam disponíveis."
      }
    ],
    "id": "t00",
    "media": [
      {
        "src": "/ajuda/img-01.jpg",
        "caption": "Tela de acesso — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Primeiros passos",
    "t": "Dashboard",
    "b": "Consulte a visão geral: receita do mês, contas a pagar e receber, disponibilidade da frota e próximas retiradas. Os indicadores dependem das permissões e dos registros atualizados.",
    "q": [
      {
        "t": "Como interpretar o Dashboard?",
        "b": "Confira os totais acumulados a pagar e receber, receita bruta do mês e próximas retiradas. Os indicadores dependem dos registros e das permissões. A disponibilidade deve ser interpretada conforme a situação cadastrada dos veículos."
      }
    ],
    "id": "t01",
    "media": [
      {
        "src": "/ajuda/img-02.jpg",
        "caption": "Visão geral — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Gestão à Vista",
    "t": "Pendências",
    "b": "Abra Nova pendência. Informe título, descrição, prioridade, prazo e responsável. Exemplo: caminhão de placa fictícia ABC1D23 com dificuldade de engatar marcha. Defina os usuários autorizados a visualizar. Salve. Na listagem, edite, remarque ou conclua conforme necessário.",
    "q": [
      {
        "t": "Como criar e concluir uma pendência?",
        "b": "Abra a criação de pendência, descreva o problema, indique prazo e usuários autorizados. Exemplo: ABC1D23 com dificuldade de engatar marcha. Salve. Quando necessário, remarque ou edite; após resolver, conclua."
      }
    ],
    "id": "t02",
    "media": [
      {
        "src": "/ajuda/img-03.jpg",
        "caption": "Nova pendência — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-04.jpg",
        "caption": "Painel de pendências — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Gestão à Vista",
    "t": "Alertas automáticos",
    "b": "Os alertas dependem dos dados cadastrados e das permissões. Contrato assinado: alerta no dia seguinte ao encerramento do período de medição. Documentos da frota: 10 dias antes do vencimento. Seguros: 15 dias antes. Revisões: primeiro limite de KM ou horas atingido. Romaneios: pendência até retorno. Troca de pneus: pendência de devolução das carcaças. Corretores e ajudas recorrentes: confirmação cinco dias antes do vencimento.",
    "q": [
      {
        "t": "Por que aparecem alertas?",
        "b": "Os alertas dependem dos dados cadastrados e das permissões. Contrato assinado: alerta no dia seguinte ao encerramento do período de medição. Documentos da frota: 10 dias antes do vencimento. Seguros: 15 dias antes. Revisões: primeiro limite de KM ou horas atingido. Romaneios: pendência até retorno. Troca de pneus: pendência de devolução das carcaças. Corretores e ajudas recorrentes: confirmação cinco dias antes do vencimento."
      },
      {
        "t": "Por que não apareceu um alerta?",
        "b": "Confira os dados de origem, a situação do contrato, a atualização das leituras e as permissões do usuário. Sem o cadastro correspondente, a automação não dispõe da referência necessária."
      }
    ],
    "id": "t03",
    "media": [
      {
        "src": "/ajuda/img-05.jpg",
        "caption": "Alertas na Gestão à Vista — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Financeiro",
    "t": "Contas a pagar",
    "b": "Cadastre despesas manuais, valor e vencimento. Vincule a placa quando a despesa pertencer ao veículo. Exemplo: seguro. ATENÇÃO: uma manutenção de R$ 100 já lançada na OS não deve ser novamente atribuída à placa no financeiro manual, pois o resultado mostrará R$ 200 de despesa. Ao pagar, selecione a conta de saída.",
    "q": [
      {
        "t": "O que é contas a pagar?",
        "b": "É o controle das obrigações financeiras ainda não pagas. Diferencie a criação da obrigação da baixa efetiva: só registre pagamento quando ele ocorrer."
      },
      {
        "t": "Como lançar uma despesa manual?",
        "b": "Acesse Financeiro → Contas a pagar e inicie um lançamento. Identifique a despesa, informe valor e vencimento e vincule a placa somente se for custo do veículo. Exemplo: seguro de R$ 800 com vencimento dia 20. Confira e salve. O lançamento passa a compor as obrigações."
      },
      {
        "t": "Como lançar uma despesa parcelada?",
        "b": "Exemplo: compra de R$ 3.000 em três parcelas de R$ 1.000. Registre cada obrigação com seu valor e vencimento conforme o contrato. Se a tela oferecer geração de parcelas, confira cada linha antes de salvar; caso contrário, lance individualmente. O botão exato de parcelamento manual ainda precisa ser confirmado."
      },
      {
        "t": "Como evitar duplicidade de custo por placa?",
        "b": "Uma OS de R$ 100 já atribuída ao caminhão entra no resultado operacional. Se lançar outros R$ 100 manualmente com a mesma placa para representar a mesma despesa, o resultado poderá mostrar R$ 200. Não atribua novamente o mesmo custo; confira a origem antes do lançamento."
      },
      {
        "t": "Como registrar o pagamento?",
        "b": "Localize a obrigação, registre a baixa e selecione a conta bancária de saída. Confira valor e data. Não confunda vencimento com data de pagamento."
      },
      {
        "t": "Como lançar boletos de peças e serviços sem duplicar custos?",
        "b": "Exemplo: peças de R$ 3.000 utilizadas em uma OS. Registre o custo na OS vinculada à placa. No Financeiro, lance os três boletos de R$ 1.000 sem placa. O financeiro controla os pagamentos da empresa e a OS atribui o custo ao veículo. Se a receita for R$ 25.000 e outros custos R$ 7.000, o resultado correto é R$ 15.000; com duplicidade seria R$ 12.000."
      }
    ],
    "id": "t04",
    "media": [
      {
        "src": "/ajuda/img-06.jpg",
        "caption": "Nova despesa e parcelas — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-07.jpg",
        "caption": "Contas a pagar — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Financeiro",
    "t": "Contas a receber e a vencer",
    "b": "Cadastre receitas manuais, como venda de ferramenta ou caminhão, quando não forem geradas por outro módulo. Consulte os próximos vencimentos. Ao receber, selecione a conta de entrada. É possível remarcar o vencimento ou encaminhar o valor à inadimplência.",
    "q": [
      {
        "t": "Como lançar receita manualmente?",
        "b": "Acesse Contas a receber, inicie um lançamento, identifique a negociação, valor e vencimento. Exemplo: venda de ferramenta de R$ 500. Confira se não foi gerada pelo módulo Vendas antes de salvar."
      },
      {
        "t": "Como registrar recebimento ou remarcar?",
        "b": "Localize o recebível. Se recebeu, registre a baixa e selecione a conta de entrada. Se o cliente apenas prometeu pagar em outra data, remarque o vencimento, sem registrar recebimento inexistente."
      },
      {
        "t": "Como consultar contas a vencer?",
        "b": "Consulte os próximos vencimentos para planejar o caixa. A previsão não representa dinheiro já recebido. Confira as datas e os lançamentos pendentes."
      }
    ],
    "id": "t05",
    "media": [
      {
        "src": "/ajuda/img-08.jpg",
        "caption": "Contas a receber — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Financeiro",
    "t": "Inadimplência e negociação",
    "b": "Transfira recebimentos de difícil recuperação para Inadimplência. O valor permanece registrado, mas sai da previsão do fluxo de caixa. Exemplo: dívida de R$ 100 mil renegociada em 10 parcelas de R$ 10 mil. Abra Negociação, informe valores e datas, gere as parcelas e salve. Os novos vencimentos retornam ao contas a receber e ao fluxo de caixa.",
    "q": [
      {
        "t": "O que acontece na inadimplência?",
        "b": "Transfira o recebível de recuperação duvidosa. Ele continua registrado, mas deixa a previsão de caixa e aparece como perda operacional. Isso não equivale necessariamente a baixa contábil definitiva."
      },
      {
        "t": "Como renegociar uma dívida?",
        "b": "Abra a negociação da dívida. Exemplo: R$ 100.000 em dez parcelas de R$ 10.000, com intervalos de 30 dias. Informe valores e datas, confira o total, gere e salve. As novas parcelas retornam ao contas a receber e à previsão de caixa."
      }
    ],
    "id": "t06",
    "media": [
      {
        "src": "/ajuda/img-09.jpg",
        "caption": "Negociação de inadimplência — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Financeiro",
    "t": "Contas bancárias e acertos",
    "b": "Selecione a conta de origem em cada pagamento e a conta de destino em cada recebimento. Para ajustar o saldo, utilize o acerto de conta ou caixa, informe o valor e o motivo. A operação fica registrada na auditoria.",
    "q": [
      {
        "t": "Como acertar saldo bancário?",
        "b": "Compare saldo real e saldo registrado. Use o acerto de conta, informe valor e motivo, confira a conta correta. Não use acerto para esconder uma despesa ou receita não lançada. A operação fica na auditoria."
      }
    ],
    "id": "t07",
    "media": [],
    "docs": []
  },
  {
    "g": "Financeiro",
    "t": "Corretores e ajudas de custo",
    "b": "Corretores e ajudas de custo de motoristas são controles distintos, com a mesma lógica de recorrência. Informe beneficiário, valor combinado, vencimento e dados de pagamento, inclusive PIX. Se recorrente, o sistema solicita confirmação na Gestão à Vista cinco dias antes do vencimento. Confirmar gera Contas a pagar; recusar não gera a obrigação daquele período. Enquanto ativa, a recorrência continua nos meses seguintes.",
    "q": [
      {
        "t": "Como funciona a recorrência?",
        "b": "Exemplo: cadastre no dia 20 uma ajuda de R$ 1.500 com vencimento dia 30 e marque recorrente. No dia 25 aparece a confirmação. Confirme para gerar Contas a pagar ou recuse para não gerar. No próximo mês, o sistema volta a solicitar confirmação cinco dias antes do vencimento."
      }
    ],
    "id": "t08",
    "media": [
      {
        "src": "/ajuda/img-10.jpg",
        "caption": "Cadastro de ajuda de custo — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Financeiro",
    "t": "Seguros",
    "b": "Cadastre número da apólice, vencimento e selecione as placas cobertas. Uma apólice pode abranger vários veículos. O sistema alerta 15 dias antes do vencimento. Atualize os dados após a renovação.",
    "q": [
      {
        "t": "Como cadastrar seguro de vários veículos?",
        "b": "Informe número da apólice, vencimento e placas cobertas. Salve e confira os vínculos. O alerta aparece 15 dias antes do vencimento. Atualize a apólice quando renovar."
      }
    ],
    "id": "t09",
    "media": [],
    "docs": []
  },
  {
    "g": "Locações",
    "t": "Clientes, fornecedores e parceiros",
    "b": "Cadastre clientes para uso nas operações. No fornecedor, registre condições comerciais como pagamento à vista ou boleto. No parceiro, registre dados e chave Pix para conferência antes do pagamento. A medição de terceiros aceita parceiro cadastrado ou nome manual.",
    "q": [
      {
        "t": "Como cadastrar cliente, fornecedor ou parceiro?",
        "b": "Identifique a categoria correta. Cliente contrata a locação; fornecedor vende produtos ou serviços; parceiro fornece equipamento sublocado. Registre condições comerciais do fornecedor e chave Pix do parceiro para conferência. Na medição de terceiros também é possível informar parceiro manualmente."
      },
      {
        "t": "Preciso cadastrar cliente ou parceiro?",
        "b": "Não. É possível informar os dados manualmente na medição. O cadastro facilita a consulta e reaproveitamento de nome, e-mail, contatos e dados de pagamento."
      },
      {
        "t": "Por que cadastrar fornecedores?",
        "b": "Registre vendedor, telefone e condição comercial (à vista, boleto etc.). Ao organizar uma compra, selecione o fornecedor e crie uma lista específica para ele."
      }
    ],
    "id": "t10",
    "media": [],
    "docs": []
  },
  {
    "g": "Locações",
    "t": "Propostas comerciais",
    "b": "Crie uma proposta, selecione empresa emitente e cliente, preencha equipamento e condições comerciais. Edite os textos pré-configurados ou desmarque cláusulas que não devem aparecer, como garantia mínima por regime de turnos. A empresa informada manualmente (nome, CNPJ e cidade) não terá logomarca. Para exibir logo, selecione uma empresa cadastrada. Salve, gere PDF e envie ao cliente.",
    "q": [
      {
        "t": "Como escolher cláusulas e empresa emitente?",
        "b": "Selecione empresa cadastrada para utilizar sua logomarca. Se informar empresa manualmente, a proposta não terá logo. Revise os textos pré-configurados e desmarque cláusulas não aplicáveis. Salve, gere o documento e envie."
      },
      {
        "t": "Como escolher cláusulas e emitente?",
        "b": "Selecione uma empresa cadastrada para usar seus dados e logomarca, ou informe o emitente manualmente sem logomarca. Marque as cláusulas aplicáveis, edite os textos e desmarque as que não devem aparecer. Salve e gere o PDF. A proposta permanece disponível para consulta."
      },
      {
        "t": "Como interpretar o exemplo de proposta?",
        "b": "No documento de demonstração, um turno tem 200 horas a R$ 150, total R$ 30.000; dois turnos têm 300 horas a R$ 145, total R$ 43.500. A franquia é de 4.000 km/mês. As cláusulas selecionadas aparecem nas páginas seguintes."
      }
    ],
    "id": "t11",
    "media": [
      {
        "src": "/ajuda/img-11.jpg",
        "caption": "Dados da proposta — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-12.jpg",
        "caption": "Condições comerciais — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-13.jpg",
        "caption": "Cláusulas selecionáveis — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-14.jpg",
        "caption": "Proposta comercial — página 1, exemplo real com dados ocultados."
      },
      {
        "src": "/ajuda/img-15.jpg",
        "caption": "Proposta comercial — página 2, exemplo real com dados ocultados."
      },
      {
        "src": "/ajuda/img-16.jpg",
        "caption": "Proposta comercial — página 3, exemplo real com dados ocultados."
      },
      {
        "src": "/ajuda/img-17.jpg",
        "caption": "Proposta comercial — página 4, exemplo real com dados ocultados."
      }
    ],
    "docs": [
      {
        "src": "/ajuda/doc-18.pdf",
        "caption": "Proposta comercial (PDF de demonstração)"
      }
    ]
  },
  {
    "g": "Locações",
    "t": "Contratos",
    "b": "A partir da proposta aprovada, gere o contrato e complete as informações. A proposta vinculada ao contrato não poderá mais ser alterada. Informe o período de medição, salve e, após assinatura, reabra e marque Contrato assinado. O alerta será gerado no dia seguinte ao encerramento do período. O contrato é opcional para criar uma medição manual.",
    "q": [
      {
        "t": "Como ativar alertas de medição?",
        "b": "Cadastre o período e marque o contrato como assinado após salvar. Período 01 a 20: alerta dia 21; 21 a 20: dia 21; 16 a 15: dia 16; 01 a 30/31: dia 1 do mês seguinte. O sistema reconhece o último dia do mês no período mensal. O alerta lembra de elaborar a medição, não é vencimento financeiro nem geração automática da medição."
      },
      {
        "t": "Posso medir sem contrato?",
        "b": "Sim. Informe os dados manualmente ou utilize cadastros existentes. Sem contrato assinado e período cadastrado, não haverá o alerta contratual automático."
      },
      {
        "t": "Por que vincular a proposta ao contrato?",
        "b": "Preserva as condições comerciais aprovadas e permite consultar os dados negociados. Após o vínculo, a proposta fica bloqueada para alterações."
      }
    ],
    "id": "t12",
    "media": [],
    "docs": []
  },
  {
    "g": "Locações",
    "t": "Mobilização e desmobilização",
    "b": "Escolha o tipo de operação e informe data de saída ou chegada, identificação, KM ou horímetro, pneus e observações. Exemplo de número de fogo no segundo eixo: 1020/1021 - 1025/1028; os pares representam os lados esquerdo e direito. Padronize a ordem interno/externo na empresa. Selecione checklist e marque os itens presentes (macaco, chave de roda, pino de reboque). Anexe fotos, salve e gere PDF. Na desmobilização, gere Venda/Avaria se necessário. Após aprovação da venda vinculada, a desmobilização sai da lista ativa e fica arquivada em ZIP.",
    "q": [
      {
        "t": "Como preencher pneus e checklist?",
        "b": "Informe origem, destino, datas, KM ou horas. Registre números de fogo por eixo; exemplo 1020/1021 - 1025/1028, pares esquerdo e direito. Padronize a ordem interna e externa. Selecione checklist e confira itens, anexe fotos e gere relatório."
      },
      {
        "t": "Como tratar avaria na devolução?",
        "b": "Na desmobilização, documente o estado do equipamento e anexe fotos. Gere Venda/Avaria quando necessário. Após aprovação da venda vinculada, a desmobilização sai da lista ativa e permanece arquivada em ZIP."
      }
    ],
    "id": "t13",
    "media": [
      {
        "src": "/ajuda/img-19.jpg",
        "caption": "Dados de mobilização — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-20.jpg",
        "caption": "Pneus por eixo e observações — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-21.jpg",
        "caption": "Relatório de mobilização — página 1, exemplo real com dados ocultados."
      }
    ],
    "docs": [
      {
        "src": "/ajuda/doc-22.pdf",
        "caption": "Relatório de mobilização (PDF de demonstração)"
      }
    ]
  },
  {
    "g": "Locações",
    "t": "Medição de frota cadastrada",
    "b": "Selecione o veículo da frota e o contratante. Informe período, modalidade mensal ou por hora, quantidade, valores, descontos, impostos, comissões e ajudas de custo aplicáveis. Revise, salve e aprove conforme a operação. A aprovação gera o recebível correspondente. Não duplique manualmente no financeiro.",
    "q": [
      {
        "t": "Como calcular medição mensal?",
        "b": "Exemplo didático: mensalidade R$ 14.000, mês de 31 dias, 23 dias trabalhados. R$ 14.000 ÷ 31 × 23 = R$ 10.387,10. Confira período, valores e acréscimos antes de aprovar. A aprovação gera contas a receber."
      },
      {
        "t": "Como calcular medição por hora?",
        "b": "Exemplo: 180 horas trabalhadas a R$ 150 = R$ 27.000. Informe horas contratadas e trabalhadas conforme o contrato e confira adicionais e descontos. Salve e aprove após conferência."
      },
      {
        "t": "Como criar medição manual?",
        "b": "Escolha a modalidade, informe cliente cadastrado ou manual, contrato cadastrado ou sem contrato, placa e período. Preencha os valores e condições da locação. Revise e salve. Após aprovação, a cobrança vai para Contas a receber."
      },
      {
        "t": "Como interpretar a medição mensal e por hora?",
        "b": "Exemplo mensal: R$ 14.000 ÷ 31 × 23 = R$ 10.387,10; com avaria de R$ 1,50, total R$ 10.388,60. Exemplo por hora: 180 × R$ 150 = R$ 27.000; com excedente de R$ 1, total R$ 27.001. São exemplos dos documentos fornecidos."
      }
    ],
    "id": "t14",
    "media": [
      {
        "src": "/ajuda/img-23.jpg",
        "caption": "Formulário de medição — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-24.jpg",
        "caption": "Medição por hora — página 1, exemplo real com dados ocultados."
      },
      {
        "src": "/ajuda/img-25.jpg",
        "caption": "Medição mensal com avaria — página 1, exemplo real com dados ocultados."
      }
    ],
    "docs": [
      {
        "src": "/ajuda/doc-26.pdf",
        "caption": "Medição por hora (PDF de demonstração)"
      },
      {
        "src": "/ajuda/doc-27.pdf",
        "caption": "Medição mensal com avaria (PDF de demonstração)"
      }
    ]
  },
  {
    "g": "Locações",
    "t": "Medição de terceiros e parceiro",
    "b": "Exemplo: caminhão de José sublocado à construtora RX. Informe placa manual, contratante e parceiro. Preencha valores de ambos, modalidade mensal ou por hora, horas, corretores, ajuda de custo, descontos e percentual de impostos quando aplicável. Salve: aparecem duas medições. Aprove PRIMEIRO a do contratante, que gera contas a receber. Depois aprove a do parceiro, que gera contas a pagar. As comissões também geram contas a pagar. Não é possível aprovar o parceiro antes do contratante.",
    "q": [
      {
        "t": "Por que existem duas medições?",
        "b": "Na sublocação, uma medição representa a cobrança ao contratante e outra o pagamento ao parceiro. Informe placa manual, parceiro e valores de cada lado. Aprove primeiro o contratante (contas a receber), depois o parceiro (contas a pagar). Comissões aplicáveis também geram obrigações."
      },
      {
        "t": "Por que a aprovação do parceiro está bloqueada?",
        "b": "Ao criar medição com parceiro, preencha as duas medições conjuntamente. Salve e localize as duas no painel. Aprove primeiro a do contratante, que vai para Contas a receber. A aprovação do parceiro é liberada e, após aprovada, gera Contas a pagar, incluindo obrigações adicionais aplicáveis, como corretagem. Aprovação não equivale a recebimento ou pagamento."
      },
      {
        "t": "Como interpretar o PDF do parceiro?",
        "b": "No exemplo fornecido, 180 horas a R$ 140 somam R$ 25.200; excedente de R$ 1 e desconto de R$ 2.855,27 resultam em R$ 22.345,73. Confira os valores e percentuais antes de aprovar."
      }
    ],
    "id": "t15",
    "media": [
      {
        "src": "/ajuda/img-28.jpg",
        "caption": "Medição do parceiro — página 1, exemplo real com dados ocultados."
      }
    ],
    "docs": [
      {
        "src": "/ajuda/doc-29.pdf",
        "caption": "Medição do parceiro (PDF de demonstração)"
      }
    ]
  },
  {
    "g": "Locações",
    "t": "NFE",
    "b": "Atalho para o portal governamental de emissão de notas fiscais eletrônicas. A emissão ocorre no portal externo, não diretamente no iLoca. Verifique as obrigações fiscais aplicáveis com a contabilidade.",
    "q": [
      {
        "t": "O iLoca emite nota fiscal?",
        "b": "O menu NFE é um atalho ao portal externo. A emissão não ocorre diretamente no iLoca. Confirme a obrigação fiscal com a contabilidade."
      }
    ],
    "id": "t16",
    "media": [],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Frota e implementos",
    "b": "Selecione Novo veículo ou Novo implemento. Informe empresa, tipo, placa ou identificação, KM e horímetro atuais (zero quando novo), documentação e fotos. Cadastre implementos independentes, como concha reserva, ou vincule um ou mais implementos ao veículo já cadastrado.",
    "q": [
      {
        "t": "Como cadastrar um veículo?",
        "b": "Acesse Operacional → Frota → Novo veículo. Selecione empresa e tipo, informe placa ou identificação, dados cadastrais, KM e horímetro atuais. Se novo, informe zero quando aplicável. Cadastre documentos e fotos. Confira antes de salvar; os dados serão usados nas operações e alertas."
      },
      {
        "t": "Como cadastrar implemento independente?",
        "b": "Use Novo implemento para cadastrar um item que pode ficar no estoque de implementos, como uma concha reserva. Identifique o item individualmente. Não é necessário vinculá-lo imediatamente a um veículo."
      },
      {
        "t": "Como vincular implementos ao veículo?",
        "b": "Cadastre primeiro o veículo e o implemento. No cadastro da frota, vincule o implemento ao veículo correspondente. É possível vincular mais de um. Diferencie o item independente daquele que está atrelado; confira a associação ao trocar de equipamento. O procedimento exato de desvinculação será validado na tela."
      }
    ],
    "id": "t17",
    "media": [
      {
        "src": "/ajuda/img-30.jpg",
        "caption": "Cadastro de veículo — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-31.jpg",
        "caption": "Cadastro de implemento — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Financiamento",
    "b": "Informe modalidade CDC, FINAME ou leasing, banco, entrada e parcelas. Exemplo: 10 parcelas fixas de R$ 1.000, primeiro vencimento 15/12/2026. Clique Gerar parcelas para preencher os vencimentos seguintes. Confira antes de salvar.",
    "q": [
      {
        "t": "Como cadastrar financiamento com parcelas fixas?",
        "b": "Na frota, abra o cadastro do veículo e informe modalidade CDC, FINAME ou leasing, instituição financeira e entrada. Informe quantidade, valor fixo e primeiro vencimento. Exemplo: 10 × R$ 1.000, primeiro vencimento 15/12/2026. Gere parcelas, confira datas e valores e salve. As obrigações vão para Contas a pagar. Não repita o lançamento manualmente."
      },
      {
        "t": "Como cadastrar financiamento com parcelas variáveis?",
        "b": "Use os valores da planilha bancária. Parcelas SAC normalmente diminuem, mas outros contratos podem aumentar ou sofrer reajustes. Informe individualmente cada valor e vencimento; não replique um valor fixo. Exemplo: R$ 1.200, R$ 1.150, R$ 1.100, R$ 1.050 e R$ 1.000, total R$ 5.500. Confira antes de salvar. O iLoca não deve presumir juros ou calcular uma evolução não informada. Confira as obrigações em Contas a pagar."
      }
    ],
    "id": "t18",
    "media": [
      {
        "src": "/ajuda/img-32.jpg",
        "caption": "Informações financeiras do implemento — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Plano de manutenção e OS",
    "b": "Na frota, abra Plano e cadastre cada item e intervalo de KM e/ou horas. Exemplo ilustrativo: óleo de transmissão a cada 10.000 km ou 2.000 horas. Use OS de Plano de Manutenção para serviços do plano: ela mostra os itens vencidos pelo KM/horímetro já marcados, e só os itens marcados recomeçam a contar. Corretiva é para falhas e quebras. Troca de pneus é a modalidade para retirada de pneus do estoque.",
    "q": [
      {
        "t": "O que é a OS de Plano de Manutenção?",
        "b": "É a manutenção programada conforme o plano cadastrado do veículo. Exemplo: troca de óleo em intervalo definido pela empresa conforme orientação técnica. Ao informar o KM ou horímetro (na OS ou no Acompanhamento de Revisão), o sistema mostra quais itens do plano estão a realizar. Na OS, os itens vencidos já vêm marcados; desmarque o que não foi feito ou marque o que foi adiantado. Só os itens marcados recomeçam a contar do KM/horímetro da OS."
      },
      {
        "t": "O que é manutenção corretiva?",
        "b": "É o serviço para corrigir defeito ou quebra, como falha de embreagem. Registre a OS corretiva. Ela não substitui a OS de Plano de Manutenção nem reinicia os itens do plano."
      },
      {
        "t": "Como cadastrar plano de manutenção?",
        "b": "Na frota, abra o plano do veículo. Cadastre o item e intervalo em KM e/ou horas. Exemplo didático: 10.000 km ou 500 horas. Para máquina controlada por horas, informe apenas o intervalo aplicável. Use a recomendação técnica real do equipamento, não os valores deste exemplo."
      },
      {
        "t": "Por que finalizar a OS de Plano de Manutenção?",
        "b": "A OS aberta não comprova que o serviço foi concluído. Finalize após executar e conferir KM ou horas. Cada item do plano conta a partir da última OS de Plano de Manutenção em que foi marcado como realizado."
      },
      {
        "t": "Como lançar uma manutenção com produtos do estoque?",
        "b": "Crie a OS, selecione o veículo e os produtos cadastrados, informe as quantidades e confira o custo interno. Ao finalizar, a saída do estoque e o custo do veículo são registrados."
      },
      {
        "t": "Como lançar peças e serviços manualmente?",
        "b": "Na OS, informe os itens e valores sem precisar cadastrá-los no almoxarifado. Exemplo: óleo R$ 350, filtros R$ 250 e mão de obra R$ 400, total R$ 1.000."
      },
      {
        "t": "Como registrar uma revisão terceirizada rapidamente?",
        "b": "Crie uma OS de revisão, informe KM e/ou horímetro, descreva o serviço, anexe uma foto da nota da oficina e informe o total, por exemplo R$ 1.000. Salve e finalize. O custo entra no resultado do veículo e o documento fica no histórico. Lance o boleto separadamente no Financeiro sem placa."
      }
    ],
    "id": "t19",
    "media": [
      {
        "src": "/ajuda/img-33.jpg",
        "caption": "Plano de manutenção — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-34.jpg",
        "caption": "Ordem de serviço — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-35.jpg",
        "caption": "Lista de manutenções — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Acompanhamento de revisão",
    "b": "Todo veículo cadastrado na Frota aparece na aba Acomp. Frota; inclua o plano de manutenção pelo botão Plano. A referência inicial vem do cadastro da frota. Depois, a última OS de Plano de Manutenção correspondente finalizada atualiza automaticamente a referência. Informe KM e horímetro atuais periodicamente no Acompanhamento de revisão. O primeiro limite atingido gera alerta nesse painel e na Gestão à Vista. Também é possível acompanhar manualmente uma placa de terceiro sem cadastrá-la na frota.",
    "q": [
      {
        "t": "Como é calculada a próxima revisão?",
        "b": "Última OS de Plano de Manutenção finalizada: 120.000 km. Intervalo do plano: 10.000 km. Próxima revisão: 130.000 km. No acompanhamento, informe KM atual: 128.000 km, faltam 2.000 km. Ao atingir 130.000 km, gera alerta na Gestão à Vista. Se houver limite em horas também, vale o primeiro atingido."
      },
      {
        "t": "Como acompanhar veículo de parceiro?",
        "b": "Para equipamento não cadastrado na frota, utilize acompanhamento manual. Informe e atualize os dados de revisão e leitura conforme o controle disponível. Não espere a integração automática de OS da frota própria."
      },
      {
        "t": "O que acontece após finalizar uma OS de Plano de Manutenção?",
        "b": "Exemplo: revisão realizada a 1.000 km e 200 horas. Ao finalizar a OS, esses valores passam a aparecer como última revisão. Com intervalo ilustrativo de 1.000 km ou 200 horas, a próxima revisão será a 2.000 km ou 400 horas. Continue atualizando as leituras; não precisa recriar o plano."
      },
      {
        "t": "Como suspender um alerta?",
        "b": "O usuário autorizado pode suspender o alerta por 30 dias. Isso não equivale à realização da manutenção nem altera a referência da última revisão. Cada item do plano possui seu controle."
      }
    ],
    "id": "t20",
    "media": [
      {
        "src": "/ajuda/img-36.jpg",
        "caption": "Editar acompanhamento — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Vendas e avarias",
    "b": "Venda independente de pneu: selecione a identificação do pneu para baixar o estoque. Avaria: registre os custos da desmobilização, gere PDF e envie com o relatório ao cliente. Após aprovação, vincule a venda à medição. Contratante: R$ 10.000 de locação + R$ 5.000 de avaria = R$ 15.000. Parceiro: R$ 10.000 - R$ 5.000 = R$ 5.000. O documento discrimina o acréscimo ou desconto.",
    "q": [
      {
        "t": "Como cobrar ou descontar avarias?",
        "b": "Registre custos, gere documento e envie junto da desmobilização. Após aprovação, vincule à medição. Contratante: R$ 10.000 + R$ 5.000 = R$ 15.000. Parceiro: R$ 10.000 − R$ 5.000 = R$ 5.000. Confira o sinal do lançamento."
      },
      {
        "t": "Como vender um pneu do estoque?",
        "b": "Na venda independente, selecione a identificação do pneu cadastrado. Confira valor e item antes de concluir. A operação baixa o pneu do estoque; não faça segunda baixa manual."
      },
      {
        "t": "Como vender peças e suprimentos do almoxarifado?",
        "b": "Use Vendas/Avarias para comercializar produtos do estoque para parceiros ou terceiros. Não utilize uma OS de manutenção da frota própria para essa saída comercial."
      },
      {
        "t": "Como descontar uma despesa do parceiro?",
        "b": "Gere venda de R$ 1.000 para desconto em medição. Na época da medição, consulte e vincule essa venda. Se o valor original for R$ 10.000, o líquido será R$ 9.000 a pagar ao parceiro após aprovação."
      }
    ],
    "id": "t21",
    "media": [],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Suprimentos e almoxarifado",
    "b": "Cadastre produtos, quantidade, estoque mínimo, preço de aquisição, margem de perda, custo interno e preço de venda. Movimente entradas e saídas. Exemplo: óleo a R$ 10/litro com 5% de perda gera custo interno de R$ 10,50/litro; 20 litros na OS custam R$ 210. Toda OS usa custo interno, não preço de venda.",
    "q": [
      {
        "t": "Como calcular custo interno de suprimento?",
        "b": "Óleo comprado por R$ 10/L com acréscimo de perda de 5%: custo interno R$ 10,50/L. Em uma OS com 20 L, custo R$ 210. O preço de venda é separado e não deve ser confundido com custo interno."
      },
      {
        "t": "Como cadastrar um item e dar entrada?",
        "b": "Informe identificação, descrição, unidade, quantidade inicial, estoque mínimo e custo de aquisição. Exemplo: 200 litros por R$ 2.000, custo unitário R$ 10."
      },
      {
        "t": "Qual a diferença entre uso interno e venda?",
        "b": "Uso interno: custo de aquisição ajustado pelo percentual de perda estimada, atribuído ao veículo pela OS. Venda: configure o percentual comercial e utilize Vendas/Avarias. Não confunda o custo interno com o preço comercial."
      },
      {
        "t": "O percentual de perda elimina diferenças físicas?",
        "b": "Não. Um acréscimo de 5% sobre R$ 10 gera custo interno de R$ 10,50; 20 litros na OS custam R$ 210. O percentual rateia perdas estimadas; continue conferindo o estoque físico."
      },
      {
        "t": "É obrigatório ter almoxarifado para registrar manutenção?",
        "b": "Não. É possível informar produtos manualmente ou apenas o valor total da nota de uma oficina terceirizada."
      }
    ],
    "id": "t22",
    "media": [
      {
        "src": "/ajuda/img-37.jpg",
        "caption": "Novo item de estoque — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-38.jpg",
        "caption": "Estoque de suprimentos — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-39.jpg",
        "caption": "Configuração de uso interno — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Operacional",
    "t": "Estoque de pneus e reforma",
    "b": "Cadastre identificação, marca, modelo, medida, DOT, condição novo/usado/reformado, custo e número de reformas. DOT 2521 indica semana 25 de 2021. Pneus em estoque acima de cinco anos geram alerta informativo. Para reforma, gere romaneio de saída e registre retorno. Para instalação, use OS de troca de pneus; devolva as carcaças retiradas ao estoque.",
    "q": [
      {
        "t": "Como enviar e retornar pneus da reforma?",
        "b": "Informe reformadora, saída, previsão de retorno e selecione pneus. Gere o romaneio. Na Gestão à Vista, clique em Retornar e confira cada pneu, registrando situação, borracha, tipo e valor da reforma quando aplicável."
      },
      {
        "t": "Como funciona a troca de pneus pela OS?",
        "b": "Selecione pneus do estoque na OS de troca. Ao finalizar, os pneus instalados saem do estoque e o sistema cria pendência de retorno das carcaças retiradas. Se instalou dois, devolva dois, mesmo se um estiver estourado, para destinação posterior."
      },
      {
        "t": "Como interpretar DOT e idade?",
        "b": "DOT 2521 indica semana 25 de 2021. Cadastre corretamente fabricação, condição e reformas. O alerta de mais de cinco anos em estoque é informativo, não condenação automática."
      },
      {
        "t": "Como cadastrar dez pneus iguais?",
        "b": "Cadastre dez registros individuais, cada um com seu valor de aquisição, condição, DOT e número de fogo se a empresa utilizar essa identificação. Exemplo: dez pneus de R$ 2.500; dois instalados por OS atribuem R$ 5.000 ao veículo, restam oito novos e duas carcaças pendentes de retorno."
      },
      {
        "t": "Como preencher o romaneio de saída?",
        "b": "Informe reformadora, data de saída, previsão de retorno e selecione individualmente os pneus. Gere o romaneio. A Gestão à Vista mantém a pendência até o retorno."
      },
      {
        "t": "Como registrar o retorno da reformadora?",
        "b": "Na Gestão à Vista, clique em Retornar. O sistema apresenta a relação do romaneio. Para cada pneu, informe reformado ou recusado. Se reformado, atualize percentual de borracha (por exemplo 100%), tipo liso ou borrachudo e valor da reforma. Confira todos os pneus. Eles retornam ao estoque com os dados e valor atualizados. A carcaça recusada também retorna para destinação posterior."
      }
    ],
    "id": "t23",
    "media": [
      {
        "src": "/ajuda/img-40.jpg",
        "caption": "Cadastro individual de pneu — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-41.jpg",
        "caption": "Estoque de pneus — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-42.jpg",
        "caption": "Retorno de romaneio — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-43.jpg",
        "caption": "Atualização de pneu — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-44.jpg",
        "caption": "Romaneio de reforma — página 1, exemplo real com dados ocultados."
      }
    ],
    "docs": [
      {
        "src": "/ajuda/doc-45.pdf",
        "caption": "Romaneio de reforma (PDF de demonstração)"
      }
    ]
  },
  {
    "g": "Operacional",
    "t": "Compras",
    "b": "Crie listas de compras para organizar os itens necessários. Selecione um fornecedor cadastrado, por exemplo Cabins BH, e crie uma lista específica. Consulte vendedor, telefone e condição de pagamento para facilitar a cotação. Não é necessário presumir emissão de pedido formal.",
    "q": [
      {
        "t": "Como organizar lista de compras?",
        "b": "Crie listas de compras para organizar os itens necessários. Selecione um fornecedor cadastrado, por exemplo Cabins BH, e crie uma lista específica. Consulte vendedor, telefone e condição de pagamento para facilitar a cotação. Não é necessário presumir emissão de pedido formal."
      }
    ],
    "id": "t24",
    "media": [],
    "docs": []
  },
  {
    "g": "Relatórios e consultas",
    "t": "Relatórios",
    "b": "Selecione o relatório necessário e utilize os filtros disponíveis. Novos relatórios poderão ser incorporados conforme a evolução do sistema.",
    "q": [
      {
        "t": "Como consultar relatórios?",
        "b": "Abra Relatórios e escolha o relatório disponível conforme a necessidade. Utilize os filtros exibidos. A lista exata de relatórios será complementada com capturas revisadas."
      }
    ],
    "id": "t25",
    "media": [
      {
        "src": "/ajuda/img-46.jpg",
        "caption": "Relatórios e filtros — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Relatórios e consultas",
    "t": "Consultas",
    "b": "Utilize os atalhos para serviços externos disponíveis no menu Consultas.",
    "q": [
      {
        "t": "Como usar consultas externas?",
        "b": "Selecione o atalho desejado em Consultas. O serviço externo pode exigir dados ou autenticação próprios."
      }
    ],
    "id": "t26",
    "media": [
      {
        "src": "/ajuda/img-47.jpg",
        "caption": "Consulta de pedágios Free Flow — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      },
      {
        "src": "/ajuda/img-48.jpg",
        "caption": "Configuração de atalhos — captura real recortada; dados de demonstração sujeitos à revisão de privacidade."
      }
    ],
    "docs": []
  },
  {
    "g": "Configurações",
    "t": "Usuários e permissões",
    "b": "Crie Novo usuário e defina ativo ou inativo. Configure permissões gerais ou por módulo. Na Gestão à Vista, escolha quais alertas e pendências aparecem para cada usuário. Exemplo: financeiro recebe alertas de medição; operacional recebe revisões e pneus. Exclusão específica exige senha Master, mesmo quando autorizada. EXCEÇÃO: usuário com permissão geral para editar e excluir todas as informações pode excluir sem nova senha Master.",
    "q": [
      {
        "t": "Como configurar permissões e alertas?",
        "b": "Crie ou edite usuário, defina situação ativa e permissões gerais ou específicas. Configure quais alertas aparecem na Gestão à Vista: financeiro pode receber medições, operacional pode receber revisões e pneus."
      },
      {
        "t": "Quando é exigida senha Master?",
        "b": "Permissão específica de exclusão não elimina a exigência de senha Master. Exceção: usuário criado com permissão geral de editar e excluir todas as informações pode excluir sem nova senha Master."
      }
    ],
    "id": "t27",
    "media": [],
    "docs": []
  },
  {
    "g": "Configurações",
    "t": "Empresas",
    "b": "Cadastre uma empresa principal responsável pelas operações do iLoca. Cadastre empresas adicionais para vincular veículos da frota e emitir propostas com razão social, CNPJ, telefone, cidade e logomarca próprios.",
    "q": [
      {
        "t": "Qual a diferença entre empresa principal e adicional?",
        "b": "A principal movimenta o iLoca. As adicionais podem emitir propostas com seus próprios dados e logomarca e ser escolhidas como a empresa de um veículo da frota. Selecione a emitente correta antes de gerar documento."
      }
    ],
    "id": "t28",
    "media": [],
    "docs": []
  },
  {
    "g": "Configurações",
    "t": "Checklists",
    "b": "Crie checklists personalizados e seus itens. Selecione o checklist adequado em manutenção, mobilização ou desmobilização. Marque os itens conferidos conforme a operação.",
    "q": [
      {
        "t": "Como criar e utilizar checklist?",
        "b": "Cadastre checklist com itens de conferência. Selecione o modelo adequado na manutenção, mobilização ou desmobilização e marque conforme a verificação real."
      }
    ],
    "id": "t29",
    "media": [],
    "docs": []
  },
  {
    "g": "Configurações",
    "t": "Auditoria",
    "b": "Consulte o histórico de operações e identifique o usuário responsável. Filtre por usuário, ação e módulo. Utilize para conferir alterações, exclusões e acertos financeiros.",
    "q": [
      {
        "t": "Como identificar quem alterou um registro?",
        "b": "Abra Auditoria e filtre por usuário, ação e módulo. Consulte o histórico para identificar alterações, exclusões e acertos."
      }
    ],
    "id": "t30",
    "media": [],
    "docs": []
  },
  {
    "g": "Suporte",
    "t": "Contato e sugestões",
    "b": "WhatsApp Sistavra: (31) 3400-1226. E-mail: contato@sistavra.com.br. Durante os 30 dias de demonstração, envie dúvidas, críticas e sugestões. O iLoca é um sistema novo em evolução contínua. Se acredita na proposta, indique a amigos e profissionais do ramo: cada indicação contribui para investir em suporte, tecnologia e melhorias mantendo um preço acessível.",
    "q": [
      {
        "t": "Como solicitar suporte?",
        "b": "WhatsApp (31) 3400-1226 ou contato@sistavra.com.br. Durante os 30 dias de teste gratuito, envie dúvidas e sugestões."
      }
    ],
    "id": "t31",
    "media": [],
    "docs": []
  }
];

/** Módulos relacionados: id do tópico -> posições em AJUDA_TOPICOS. */
export const AJUDA_RELACIONADOS: Record<string, number[]> = {"t03":[12,20,23,8,9],"t04":[19,22,23,15],"t08":[3,4],"t10":[24,14,15],"t11":[12,28],"t12":[3,11,14],"t13":[21,29],"t14":[12,15,5,21],"t15":[4,5,21],"t19":[17,20,22,23,4],"t20":[19,3,17],"t21":[13,14,15,22,23],"t22":[19,21,4],"t23":[19,3,21],"t24":[10],"t27":[3,30]};

/** Tópicos sugeridos na página inicial da ajuda (posições em AJUDA_TOPICOS). */
export const AJUDA_COMECE_POR = [0, 1, 2, 4, 12, 14, 19, 20, 22, 23];
