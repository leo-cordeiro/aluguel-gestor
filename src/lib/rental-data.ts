export const properties = [
  { id: "apt-302", name: "Apartamento 302", address: "Rua Pernambuco, 1234", area: "Savassi, Belo Horizonte", owner: "Mariana Silva", tenant: "Roberto Almeida", status: "Ocupado", rent: "R$ 3.200", contract: "Ativo", next: "10 out" },
  { id: "casa-18", name: "Casa 18", address: "Rua dos Timbiras, 820", area: "Funcionários, Belo Horizonte", owner: "Mariana Silva", tenant: "Ana Beatriz Costa", status: "Contrato encerrando", rent: "R$ 5.800", contract: "Renovação", next: "08 out" },
  { id: "apt-102", name: "Apartamento 102", address: "Av. Brasil, 1460", area: "Santa Efigênia, Belo Horizonte", owner: "Paulo Mendes", tenant: "Lucas Ribeiro", status: "Problema no pagamento", rent: "R$ 2.450", contract: "Ativo", next: "Vencido" },
  { id: "loja-04", name: "Loja 04", address: "Rua Cláudio Manoel, 410", area: "Funcionários, Belo Horizonte", owner: "Helena Duarte", tenant: "Café Aurora Ltda.", status: "Manutenção", rent: "R$ 4.900", contract: "Ativo", next: "12 out" },
  { id: "apt-704", name: "Apartamento 704", address: "Rua Tomé de Souza, 955", area: "Savassi, Belo Horizonte", owner: "Ricardo Freitas", tenant: "—", status: "Disponível", rent: "R$ 3.650", contract: "—", next: "—" },
];

export const contracts = [
  { id: "48291", property: "Apartamento 302", tenant: "Roberto Almeida", rent: "R$ 3.200", start: "01/10/2025", end: "30/09/2027", status: "Ativo", action: "Reajuste em 14 dias" },
  { id: "48177", property: "Casa 18", tenant: "Ana Beatriz Costa", rent: "R$ 5.800", start: "15/11/2024", end: "14/11/2026", status: "Renovação próxima", action: "Iniciar renovação" },
  { id: "47982", property: "Apartamento 102", tenant: "Lucas Ribeiro", rent: "R$ 2.450", start: "01/12/2024", end: "30/11/2026", status: "Renovação pendente", action: "Aguardar inquilino" },
  { id: "47410", property: "Sala 603", tenant: "Alves & Prado", rent: "R$ 4.200", start: "10/09/2023", end: "09/09/2026", status: "Expirado", action: "Regularizar" },
];

export const charges = [
  { id: "92831", tenant: "Roberto Almeida", property: "Apartamento 302", reference: "Outubro 2026", due: "10/10/2026", amount: "R$ 4.105", status: "Pendente" },
  { id: "92784", tenant: "Lucas Ribeiro", property: "Apartamento 102", reference: "Setembro 2026", due: "10/09/2026", amount: "R$ 3.290", status: "Atrasado" },
  { id: "92710", tenant: "Ana Beatriz Costa", property: "Casa 18", reference: "Setembro 2026", due: "08/09/2026", amount: "R$ 6.480", status: "Pago" },
  { id: "92655", tenant: "Café Aurora Ltda.", property: "Loja 04", reference: "Setembro 2026", due: "12/09/2026", amount: "R$ 5.760", status: "Processando" },
];

export const maintenance = [
  { id: "1284", property: "Apartamento 302", tenant: "Roberto Almeida", category: "Hidráulica", cost: "R$ 380", status: "Aguardando aprovação", created: "15 set" },
  { id: "1279", property: "Loja 04", tenant: "Café Aurora Ltda.", category: "Elétrica", cost: "R$ 1.240", status: "Em andamento", created: "12 set" },
  { id: "1272", property: "Casa 18", tenant: "Ana Beatriz Costa", category: "Telhado", cost: "R$ 860", status: "Novo", created: "10 set" },
];

export const transferRows = [
  { owner: "Mariana Silva", properties: "8 imóveis", gross: "R$ 28.400", expenses: "−R$ 3.200", fee: "−R$ 2.272", net: "R$ 22.928", status: "Pronto" },
  { owner: "Paulo Mendes", properties: "5 imóveis", gross: "R$ 16.850", expenses: "−R$ 890", fee: "−R$ 1.348", net: "R$ 14.612", status: "Pendente" },
  { owner: "Helena Duarte", properties: "12 imóveis", gross: "R$ 42.200", expenses: "−R$ 4.120", fee: "−R$ 3.376", net: "R$ 34.704", status: "Pronto" },
];