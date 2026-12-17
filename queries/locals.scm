(function_declaration) @local.scope
(closure_expression) @local.scope
(block) @local.scope
(each_statement) @local.scope
(lock_statement) @local.scope

(parameter name: (identifier) @local.definition)
(let_statement name: (identifier) @local.definition)
(each_binding (identifier) @local.definition)
(lock_statement binding: (identifier) @local.definition)

(identifier) @local.reference
