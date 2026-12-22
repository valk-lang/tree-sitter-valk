/**
 * @file Tree-sitter grammar for the Valk programming language (0.12)
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  ASSIGN: 1,
  TERNARY: 2,
  COALESCE: 3,
  OR: 4,
  AND: 5,
  BIT_OR: 6,
  BIT_XOR: 7,
  BIT_AND: 8,
  EQ: 9,
  REL: 10,
  SHIFT: 11,
  ADD: 12,
  MUL: 13,
  UNARY: 14,
  POSTFIX: 15,
  CALL: 16,
  MEMBER: 17,
};

module.exports = grammar({
  name: 'valk',

  extras: $ => [
    /\s/,
    $.doc_comment,
    $.line_comment,
  ],

  word: $ => $.identifier,

  conflicts: $ => [
    [$.parameter_list, $.function_type],
    [$._var_name, $.qualified_identifier],
    [$.primary_expression, $.qualified_identifier],
  ],

  rules: {
    source_file: $ => repeat($._top_level_item),

    _top_level_item: $ => choice(
      $.directive,
      $.use_declaration,
      $.link_declaration,
      $.function_declaration,
      $.class_declaration,
      $.struct_declaration,
      $.array_slice_declaration,
      $.interface_declaration,
      $.trait_declaration,
      $.union_declaration,
      $.enum_declaration,
      $.extend_declaration,
      $.mode_declaration,
      $.type_declaration,
      $.alias_declaration,
      $.value_declaration,
      $.global_declaration,
      $.test_declaration,
      $.bench_declaration,
      $.intrinsic_statement,
    ),

    // Comments
    doc_comment: _ => token(seq('///', /.*/)),
    line_comment: _ => token(seq('//', /[^\n]*/)),

    // Compile-time directives (#if, #elif, #else, #end, #loop, #error, #print)
    directive: $ => choice(
      seq('#if', /[^\n]*/),
      seq('#elif', /[^\n]*/),
      '#else',
      '#end',
      seq('#loop', /[^\n]*/),
      seq('#error', /[^\n]*/),
      seq('#print', /[^\n]*/),
    ),

    // Visibility markers (+, -, ~, ~+, -+, etc.)
    visibility: _ => choice('~+', '+~', '-~', '~-', '-+', '+-', '+', '-', '~'),

    // Declarations
    use_declaration: $ => seq(
      optional($.visibility),
      'use',
      choice($.string_literal, $.qualified_identifier),
      optional(seq('as', $.identifier)),
      optional($.use_list),
    ),

    use_list: $ => seq(
      '{',
      optional(commaSep1(seq($.identifier, optional(seq('as', $.identifier))))),
      '}',
    ),

    link_declaration: $ => seq(
      'link',
      optional(choice('dynamic', 'static')),
      $.string_literal,
    ),

    global_declaration: $ => seq(
      optional($.visibility),
      optional(choice('extern', 'export')),
      choice(
        seq(optional('shared'), 'global'),
        'shared',
      ),
      field('name', $.identifier),
      optional(seq(':', field('type', $.type))),
      optional(choice(
        seq('(', field('value', $.expression), ')'),
        seq('=', field('value', $.expression)),
      )),
      repeat($.compiler_flag),
      optional(';'),
    ),

    value_declaration: $ => seq(
      optional($.visibility),
      'value',
      field('name', $.identifier),
      '(',
      field('value', $.expression),
      ')',
    ),

    alias_declaration: $ => seq(
      optional($.visibility),
      'alias',
      field('name', $.identifier),
      'for',
      field('target', $.type),
    ),

    type_declaration: $ => seq(
      optional($.visibility),
      'type',
      field('name', $.identifier),
      '(',
      field('target', $.type),
      ')',
    ),

    mode_declaration: $ => seq(
      optional($.visibility),
      'mode',
      field('name', $.identifier),
      optional($.generic_parameters),
      'for',
      field('target', $.type),
      repeat($.compiler_flag),
      optional($.class_body),
    ),

    function_declaration: $ => seq(
      optional($.visibility),
      optional(choice('extern', 'export')),
      optional('static'),
      'fn',
      field('name', $.identifier),
      optional($.generic_parameters),
      $.parameter_list,
      optional(field('return_type', $.type)),
      optional($.error_spec),
      repeat($.compiler_flag),
      choice($.block, ';'),
    ),

    getter_declaration: $ => seq(
      optional($.visibility),
      'get',
      field('name', $.identifier),
      ':',
      field('type', $.type),
      optional($.error_spec),
      repeat($.compiler_flag),
      choice($.block, ';'),
    ),

    setter_declaration: $ => seq(
      optional($.visibility),
      'set',
      field('name', $.identifier),
      $.parameter_list,
      optional($.error_spec),
      repeat($.compiler_flag),
      choice($.block, ';'),
    ),

    group_declaration: $ => seq(
      optional($.visibility),
      'group',
      field('name', $.identifier),
      $.class_body,
    ),

    class_declaration: $ => seq(
      optional($.visibility),
      'class',
      field('name', $.identifier),
      optional($.generic_parameters),
      optional($.interface_impl_list),
      repeat($.compiler_flag),
      $.class_body,
    ),

    struct_declaration: $ => seq(
      optional($.visibility),
      optional('local'),
      optional('packed'),
      'struct',
      field('name', $.identifier),
      optional($.generic_parameters),
      optional($.interface_impl_list),
      repeat($.compiler_flag),
      $.class_body,
    ),

    array_slice_declaration: $ => seq(
      optional($.visibility),
      choice('array', 'slice'),
      field('name', $.identifier),
      optional($.generic_parameters),
      'of',
      field('element_type', $.type),
      optional($.interface_impl_list),
      repeat($.compiler_flag),
      $.class_body,
    ),

    interface_declaration: $ => seq(
      optional($.visibility),
      'interface',
      field('name', $.identifier),
      optional($.generic_parameters),
      repeat($.compiler_flag),
      $.class_body,
    ),

    trait_declaration: $ => seq(
      optional($.visibility),
      'trait',
      field('name', $.identifier),
      optional($.generic_parameters),
      repeat($.compiler_flag),
      $.class_body,
    ),

    extend_declaration: $ => seq(
      'extend',
      field('target', $.type),
      optional($.interface_impl_list),
      repeat($.compiler_flag),
      $.class_body,
    ),

    interface_impl_list: $ => seq(
      'is',
      $.type,
      repeat(seq('+', $.type)),
    ),

    class_body: $ => seq(
      '{',
      repeat(choice(
        $.directive,
        $.use_declaration,
        $.function_declaration,
        $.getter_declaration,
        $.setter_declaration,
        $.group_declaration,
        $.field_declaration,
      )),
      '}',
    ),

    field_declaration: $ => seq(
      optional($.visibility),
      field('name', $._var_name),
      ':',
      field('type', $.type),
      optional(seq('(', field('default', $.expression), ')')),
      repeat(choice($.field_tag, $.compiler_flag)),
      optional(','),
    ),

    union_declaration: $ => seq(
      optional($.visibility),
      'union',
      field('name', $.identifier),
      optional($.generic_parameters),
      repeat($.compiler_flag),
      '{',
      repeat(choice(
        $.directive,
        $.function_declaration,
        $.getter_declaration,
        $.union_variant,
      )),
      '}',
    ),

    union_variant: $ => seq(
      field('name', $.identifier),
      optional(seq('(', optional(commaSep1($.type)), ')')),
      repeat($.compiler_flag),
      optional(','),
    ),

    enum_declaration: $ => seq(
      optional($.visibility),
      'enum',
      field('name', $.identifier),
      optional(seq(':', field('type', $.type))),
      repeat($.compiler_flag),
      '{',
      repeat(choice(
        $.directive,
        $.function_declaration,
        $.getter_declaration,
        $.enum_item,
      )),
      '}',
    ),

    enum_item: $ => seq(
      field('name', $.identifier),
      optional(seq('(', field('value', $.expression), ')')),
      optional(','),
    ),

    test_declaration: $ => seq(
      choice('test', 'synctest'),
      field('name', $.string_literal),
      $.block,
    ),

    bench_declaration: $ => seq(
      'bench',
      field('name', $.string_literal),
      $.block,
    ),

    // Generics & Parameters
    generic_parameters: $ => seq(
      '[',
      commaSep1($.generic_parameter),
      ']',
    ),

    generic_parameter: $ => choice(
      seq('const', field('name', $.identifier), ':', field('type', $.type)),
      seq(
        field('name', $.identifier),
        optional(seq('is', $.type_constraint, repeat(seq('+', $.type_constraint)))),
      ),
    ),

    type_constraint: $ => choice($.type, $.compiler_flag),

    parameter_list: $ => seq(
      '(',
      optional(commaSep1($.parameter)),
      ')',
    ),

    parameter: $ => seq(
      optional('...'),
      field('name', $._var_name),
      optional(seq(':', field('type', $.type))),
      optional(seq('(', field('default', $.expression), ')')),
    ),

    error_spec: $ => seq(
      '!',
      $.type,
    ),

    // Field tags & compiler flags
    field_tag: $ => choice(
      $.backtick_tag,
      seq('$tag', '(', optional(commaSep1($.tag_entry)), ')'),
    ),

    backtick_tag: $ => seq(
      '`',
      optional(commaSep1($.tag_entry)),
      '`',
    ),

    tag_entry: $ => seq(
      field('key', $.identifier),
      optional(seq(':', field('value', $.string_literal))),
    ),

    flag_name: _ => /\$[_a-zA-Z][_a-zA-Z0-9]*/,

    compiler_flag: $ => prec.right(seq(
      $.flag_name,
      optional(seq('(', optional(commaSep1($.expression)), ')')),
    )),

    intrinsic_name: _ => /@[_a-zA-Z][_a-zA-Z0-9]*/,

    intrinsic_statement: $ => prec.right(seq(
      $.intrinsic_name,
      optional(seq('(', optional(commaSep1($.expression)), ')')),
    )),

    // Types
    type: $ => choice(
      $.primitive_type,
      $.type_identifier,
      $.generic_type,
      $.nullable_type,
      $.pointer_type,
      $.borrow_type,
      $.slice_type,
      $.fixed_array_type,
      $.modifier_type,
      $.function_type,
      $.union_type,
      $.tuple_type,
    ),

    primitive_type: _ => choice(
      'void', 'bool',
      'u8', 'u16', 'u32', 'u64', 'uint',
      'i8', 'i16', 'i32', 'i64', 'int',
      'f32', 'f64', 'float',
      'ptr', 'cstring', 'fnptr', 'SELF',
      /[uif](8|16|32|64)x(2|4|8|16|32|64)/,
    ),

    type_identifier: $ => $.qualified_identifier,

    generic_type: $ => prec(PREC.CALL, seq(
      $.type_identifier,
      '[',
      commaSep1($.type),
      ']',
    )),

    nullable_type: $ => prec.right(PREC.UNARY, seq('?', $.type)),
    pointer_type: $ => prec.right(PREC.UNARY, seq('*', $.type)),
    borrow_type: $ => prec.right(PREC.UNARY, seq('&', $.type)),
    slice_type: $ => seq('&', '[', $.type, ']'),
    fixed_array_type: $ => seq('[', $.type, 'x', $.expression, ']'),

    modifier_type: $ => prec.right(PREC.UNARY, seq(
      choice('local', 'mut', 'atomic', 'locked', 'shared'),
      $.type,
    )),

    function_type: $ => seq(
      'fn',
      '(',
      optional(commaSep1($.type)),
      ')',
      '(',
      optional(commaSep1($.type)),
      optional($.error_spec),
      ')',
    ),

    union_type: $ => prec.left(PREC.BIT_OR, seq($.type, '|', $.type)),

    tuple_type: $ => seq('(', $.type, ',', commaSep1($.type), ')'),

    // Statements & Blocks
    block: $ => seq(
      '{',
      repeat($._statement),
      '}',
    ),

    _statement: $ => choice(
      $.directive,
      $.let_statement,
      $.return_statement,
      $.yield_statement,
      $.throw_statement,
      $.break_statement,
      $.continue_statement,
      $.defer_statement,
      $.if_statement,
      $.while_statement,
      $.each_statement,
      $.lock_statement,
      $.expression_statement,
    ),

    _inline_or_block: $ => choice(
      $.block,
      seq(':', $._statement),
    ),

    _var_name: $ => choice($.identifier, alias(choice('copy', 'clone', 'type', 'value', 'mode', 'group', 'set', 'get'), $.identifier)),

    let_statement: $ => prec.right(seq(
      'let',
      optional('mut'),
      commaSep1Strict(seq(
        field('name', $._var_name),
        optional(seq(':', field('type', $.type))),
      )),
      optional(seq('=', field('value', $.expression))),
    )),

    return_statement: $ => prec.right(seq(
      'return',
      optional(commaSep1Strict($.expression)),
    )),

    yield_statement: $ => prec.right(seq(
      choice('<-', '<--'),
      $.expression,
    )),

    throw_statement: $ => prec.right(seq(
      'throw',
      $.expression,
    )),

    break_statement: $ => prec.right(seq('break', optional($.number_literal))),
    continue_statement: _ => 'continue',

    defer_statement: $ => seq('defer', choice($.block, $._statement)),

    if_statement: $ => prec.right(seq(
      'if',
      field('condition', $._expression_no_struct),
      field('consequence', $._inline_or_block),
      optional(seq('else', field('alternative', choice($.if_statement, $._inline_or_block)))),
    )),

    while_statement: $ => seq(
      'while',
      field('condition', $._expression_no_struct),
      field('body', $._inline_or_block),
    ),

    each_statement: $ => seq(
      'each',
      field('iterable', $._expression_no_struct),
      optional(seq('..', field('count', $._expression_no_struct))),
      optional(seq('skip', $._expression_no_struct)),
      optional(seq(
        choice('as', 'into'),
        commaSep1Strict($.each_binding),
      )),
      field('body', $._inline_or_block),
    ),

    each_binding: $ => seq(
      optional('mut'),
      optional('&'),
      $.identifier,
    ),

    lock_statement: $ => seq(
      'lock',
      optional('mut'),
      field('target', $._expression_no_struct),
      optional(seq('as', field('binding', $.identifier))),
      field('body', $._inline_or_block),
    ),

    expression_statement: $ => prec.right(seq($.expression, optional(';'))),

    // Expressions
    expression: $ => choice(
      $._expression_no_struct,
      $.struct_literal,
    ),

    _expression_no_struct: $ => choice(
      $.primary_expression,
      $.assignment_expression,
      $.ternary_expression,
      $.binary_expression,
      $.unary_expression,
      $.postfix_expression,
      $.call_expression,
      $.member_expression,
      $.deref_expression,
      $.index_expression,
      $.is_expression,
      $.error_handling_expression,
      $.null_coalesce_expression,
      $.null_or_exit_expression,
      $.unsafe_expression,
      $.co_expression,
      $.await_expression,
      $.copy_clone_expression,
      $.match_expression,
      $.value_scope_expression,
      $.brace_initializer,
      $.closure_expression,
      $.dot_initializer,
    ),

    primary_expression: $ => choice(
      $.identifier,
      prec(-1, alias(choice('copy', 'clone', 'type', 'value', 'mode', 'group', 'set', 'get'), $.identifier)),
      $.intrinsic_name,
      $.flag_name,
      $.this_expression,
      $.number_literal,
      $.string_literal,
      $.raw_string_literal,
      $.char_literal,
      $.boolean_literal,
      $.null_literal,
      $.magic_constant,
      $.embed_expression,
      $.dot_shorthand,
      $.parenthesized_expression,
    ),

    this_expression: _ => 'this',
    boolean_literal: _ => choice('true', 'false'),
    null_literal: _ => 'null',
    magic_constant: _ => choice('__PATH__', '__FILE__', '__DIR__', '__LINE__'),

    embed_expression: $ => seq(
      choice('#embed', '#embed_dir'),
      '(',
      $.string_literal,
      ')',
    ),

    dot_shorthand: $ => prec(PREC.MEMBER, seq('.', $.identifier)),

    parenthesized_expression: $ => seq('(', commaSep1($.expression), ')'),

    assignment_expression: $ => prec.right(PREC.ASSIGN, seq(
      field('left', $.expression),
      field('operator', choice('=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=')),
      field('right', $.expression),
    )),

    ternary_expression: $ => prec.right(PREC.TERNARY, seq(
      field('condition', $.expression),
      '?',
      field('consequence', $.expression),
      ':',
      field('alternative', $.expression),
    )),

    binary_expression: $ => choice(
      prec.left(PREC.OR, seq($.expression, '||', $.expression)),
      prec.left(PREC.AND, seq($.expression, '&&', $.expression)),
      prec.left(PREC.BIT_OR, seq($.expression, '|', $.expression)),
      prec.left(PREC.BIT_XOR, seq($.expression, '^', $.expression)),
      prec.left(PREC.BIT_AND, seq($.expression, '&', $.expression)),
      prec.left(PREC.EQ, seq($.expression, choice('==', '!='), $.expression)),
      prec.left(PREC.REL, seq($.expression, choice('<', '<=', '>', '>='), $.expression)),
      prec.left(PREC.SHIFT, seq($.expression, choice('<<', '>>'), $.expression)),
      prec.left(PREC.ADD, seq($.expression, choice('+', '-'), $.expression)),
      prec.left(PREC.MUL, seq($.expression, choice('*', '/', '%'), $.expression)),
    ),

    unary_expression: $ => prec.right(PREC.UNARY, seq(
      choice('-', '!', '~', '&', 'mut &', '*'),
      $.expression,
    )),

    postfix_expression: $ => prec.left(PREC.POSTFIX, seq(
      $.expression,
      choice('++', '--', '!!', '!>'),
    )),

    call_expression: $ => prec.left(PREC.CALL, seq(
      field('function', $.expression),
      optional($.type_arguments),
      $.argument_list,
    )),

    type_arguments: $ => prec.dynamic(1, seq('[', commaSep1($.type), ']')),

    argument_list: $ => seq(
      '(',
      optional(commaSep1($.argument)),
      ')',
    ),

    argument: $ => choice(
      seq('...', $.expression),
      seq(field('name', $.identifier), ':', field('value', $.expression)),
      $.expression,
    ),

    member_expression: $ => prec.left(PREC.MEMBER, seq(
      field('object', $.expression),
      choice('.', '?.'),
      field('property', choice($._var_name, $.intrinsic_name, $.flag_name)),
    )),

    deref_expression: $ => prec.left(PREC.MEMBER, seq(
      field('operand', $.expression),
      '.*',
    )),

    index_expression: $ => prec.left(PREC.CALL, seq(
      field('object', $.expression),
      '[',
      $.expression,
      optional(seq('..', $.expression)),
      ']',
    )),

    is_expression: $ => prec.left(PREC.REL, seq(
      $.expression,
      choice('is', 'is_a'),
      choice($.dot_shorthand, $.type),
    )),

    _handler_body: $ => choice(
      $.block,
      $.return_statement,
      $.yield_statement,
      $.throw_statement,
      $.break_statement,
      $.continue_statement,
      $.expression,
    ),

    error_handling_expression: $ => prec.left(PREC.COALESCE, choice(
      seq($.expression, '!?', $.expression),
      seq($.expression, '!', $._handler_body),
    )),

    null_coalesce_expression: $ => prec.left(PREC.COALESCE, seq(
      $.expression,
      '??',
      $._handler_body,
    )),

    null_or_exit_expression: $ => prec.left(PREC.COALESCE, seq(
      $.expression,
      '?!',
      $._handler_body,
    )),

    unsafe_expression: $ => prec.right(PREC.UNARY, seq(
      alias('@unsafe', $.intrinsic_name),
      choice(
        $.block,
        seq(':', $._statement),
        $.argument_list,
      ),
    )),

    co_expression: $ => prec.right(PREC.UNARY, seq('co', $.expression)),
    await_expression: $ => prec.right(PREC.UNARY, seq('await', $.expression)),

    copy_clone_expression: $ => prec.right(PREC.UNARY, seq(
      choice('copy', 'clone'),
      $.expression,
    )),

    match_expression: $ => seq(
      'match',
      field('value', $._expression_no_struct),
      optional(seq(':', field('type', $.type))),
      '{',
      repeat($.match_arm),
      '}',
    ),

    match_arm: $ => seq(
      field('pattern', choice('default', commaSep1Strict($.expression))),
      '=>',
      field('body', choice($.block, $._statement)),
      optional(','),
    ),

    value_scope_expression: $ => choice(
      seq('<{', repeat($._statement), '}'),
      prec(-1, seq('{', repeat($._statement), '}')),
    ),

    closure_expression: $ => seq(
      'fn',
      $.parameter_list,
      optional(field('return_type', $.type)),
      optional($.error_spec),
      choice(
        seq('=>', $.expression),
        $.block,
      ),
    ),

    struct_literal: $ => prec.dynamic(1, seq(
      field('type', choice($.type_identifier, $.generic_type, $.fixed_array_type)),
      '{',
      optional(optCommaSep1($.literal_entry)),
      '}',
    )),

    brace_initializer: $ => prec.dynamic(-1, seq(
      '{',
      choice(
        seq($.expression, '...'),
        seq($.literal_entry, ',', optional(optCommaSep1($.literal_entry))),
      ),
      '}',
    )),

    dot_initializer: $ => seq(
      '.{',
      optional(optCommaSep1($.literal_entry)),
      '}',
    ),

    literal_entry: $ => choice(
      seq(field('key', $.expression), '=>', field('value', $.expression)),
      seq(field('name', $.identifier), ':', field('value', $.expression)),
      seq($.expression, '...'),
      $.expression,
    ),

    // Identifiers & Literals
    qualified_identifier: $ => prec.left(seq(
      $.identifier,
      repeat(seq('.', $.identifier)),
    )),

    identifier: _ => /[_a-zA-Z][_a-zA-Z0-9]*/,

    number_literal: _ => token(choice(
      /0x[0-9a-fA-F][0-9a-fA-F_]*(\.[0-9a-fA-F][0-9a-fA-F_]*)?[pP][+-]?[0-9a-fA-F_]+/,
      /0x[0-9a-fA-F][0-9a-fA-F_]*/,
      /0b[01][01_]*/,
      /0[co][0-7][0-7_]*/,
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9_]+)?/,
      /[0-9][0-9_]*[eE][+-]?[0-9_]+/,
      /[0-9][0-9_]*/,
    )),

    raw_string_literal: _ => token(seq('r"', repeat(choice(/[^"\\]/, /\\./)), '"')),

    string_literal: $ => seq(
      '"',
      repeat(choice(
        $.escape_sequence,
        $.string_interpolation,
        $.simple_interpolation,
        $.string_content,
      )),
      '"',
    ),

    string_content: _ => choice(
      token.immediate(/[^"\\%]+/),
      token.immediate(prec(-1, '%')),
    ),

    escape_sequence: _ => token.immediate(seq(
      '\\',
      choice(
        /[nrtbfvae0'"\\%]/,
        /x[0-9a-fA-F]{2}/,
        /u\{[0-9a-fA-F]{1,6}\}/,
      ),
    )),

    string_interpolation: $ => seq(
      token.immediate(prec(2, '%{')),
      $.expression,
      optional(seq(':', $.format_specifier)),
      '}',
    ),

    format_specifier: _ => /[^}\n]+/,

    simple_interpolation: _ => token.immediate(prec(1, /%[_a-zA-Z][_a-zA-Z0-9]*/)),

    char_literal: _ => token(seq(
      "'",
      choice(/[^'\\]/, seq('\\', choice(/[nrtbfvae0'"\\]/, /x[0-9a-fA-F]{2}/))),
      "'",
    )),
  },
});

function commaSep1Strict(rule) {
  return seq(rule, repeat(seq(',', rule)));
}

function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)), optional(','));
}

function optCommaSep1(rule) {
  return seq(rule, repeat(seq(optional(','), rule)), optional(','));
}
