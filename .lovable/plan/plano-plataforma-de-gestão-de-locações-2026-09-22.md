# Plano: Plataforma de gestão de locações

## Objetivo
Construir uma aplicação SaaS responsiva em português brasileiro que funcione como central operacional de locações, com foco em exceções, prazos, transparência financeira e ações rápidas — sem padrões de CRM de vendas.

## Entregas
- Criar um shell persistente com barra lateral, busca global, menu “Novo”, notificações e perfil; no celular, adaptar para navegação compacta e ações fixas.
- Definir um sistema visual denso e acessível inspirado em shadcn/ui: superfícies neutras, azul-petróleo como ação, estados semânticos, tabelas compactas, gráficos, formulários e foco visível.
- Implementar o Dashboard como central de comando, com KPIs, pendências acionáveis, visão financeira mensal, saúde do portfólio e atividades recentes.
- Implementar páginas de Imóveis, Contratos, Cobranças, Pagamentos, Repasses, Manutenções, Proprietários, Inquilinos, Documentos, Relatórios, Notificações e Configurações.
- Implementar detalhes ricos para imóvel, contrato, cobrança, repasse, manutenção, proprietário e inquilino, sempre preservando contexto financeiro e operacional.
- Incluir estados vazios, carregamento, erro, filtros, paginação, menus, abas, tooltips, confirmações e feedback por toast.

## Fluxos interativos prioritários
1. Dashboard → contratos vencendo → lista filtrada → contrato → renovação → revisão → atualização → documento → assinatura → confirmação.
2. Dashboard → pagamentos em atraso → cobranças → detalhe → recebimento → conciliação → repasse → demonstrativo → aprovação.
3. Imóveis → adicionar imóvel → informações → detalhes → proprietário → configuração financeira → documentos → revisão → imóvel criado → detalhe.

## Responsividade
- Desktop: navegação persistente, tabelas densas e painéis lado a lado.
- Tablet: barra lateral recolhível e grids reduzidos.
- Celular: menu compacto, tabelas convertidas em cartões, alertas primeiro e ações principais fixas.

## Dados e conteúdo
Usar dados brasileiros realistas: nomes, endereços, CEP, CPF mascarado, telefones, datas, BRL, índices de reajuste, condomínio, IPTU, seguros, multas e taxas de administração.

## Detalhes técnicos
- Rotas TanStack separadas para cada área e detalhe compartilhável, todas com metadados próprios.
- Dados demonstrativos centralizados para manter consistência entre telas e fluxos.
- Componentes reutilizáveis para shell, filtros, KPIs, tabelas/cartões responsivos, status, timeline, gráficos, drawers e diálogos.
- Estado de interação local para filtros e protótipo; sem persistência em nuvem nesta etapa.
- Validação visual dos três fluxos centrais em desktop e celular.
