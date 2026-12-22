// Vue setup 的模块代码先去除 TS 类型，再由各测试注入依赖和模拟运行环境。
import ts from 'typescript'

export function javascript(source) {
  return ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  }).outputText
}
