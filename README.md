# Multislice Electron Diffraction Simulator

这是一个浏览器中的教学型 multislice 电子衍射模拟器，使用 Vite + React + TypeScript 实现。核心数值计算在 TypeScript 中完成，显示层使用 HTML Canvas 绘制 projected potential、exit wave intensity / phase 和 reciprocal-space diffraction pattern。

## Multislice 方法简介

Multislice 把样品沿电子束方向分成多个薄 slice。每个 slice 中，电子波先乘以 transmission function：

```text
psi'(x, y) = psi(x, y) * exp(i * sigma_interaction * V_slice(x, y) * dz)
```

随后在 reciprocal space 中乘以 Fresnel propagator：

```text
P(kx, ky) = exp(-i * pi * lambda * dz * (kx^2 + ky^2))
```

重复所有 slices 后得到 exit wave，再对 exit wave 做 FFT 并取强度得到电子衍射图样。显示时可使用 `log(1 + alpha * I)` 压缩动态范围。

## 运行方式

```bash
npm install
npm run dev
```

## 构建与测试

```bash
npm run build
npm run test
```

## 参数说明

- `accelerating voltage`: 加速电压，单位 kV，用于计算 relativistic electron wavelength。
- `electron wavelength`: 由加速电压计算，单位 A。
- `lattice constant`: 晶格常数 `a`，单位 A。
- `grid size`: N x N 计算网格，需为 2 的幂。
- `pixel size`: 实空间采样间隔，单位 A/px。
- `sample thickness`: 样品总厚度，单位 nm。
- `slice thickness`: 每个 slice 的厚度 `dz`，单位 A。
- `potential strength`: Gaussian projected potential 的教学缩放因子。
- `beam tilt`: 入射平面波倾转，单位 cycles/A。
- `log intensity`: 衍射图显示的对数缩放强度。

## Crystal Presets

包含 `simple cubic`、`bcc`、`fcc`、`spinel-like demo` 和 `custom atoms`。自定义原子使用 JSON：

```json
[
  {"element": "Mn", "Z": 25, "x": 0, "y": 0, "z": 0},
  {"element": "O", "Z": 8, "x": 0.25, "y": 0.25, "z": 0.25}
]
```

`spinel-like demo` 是 simplified spinel-like 教学示例，不是严格晶体学数据库结构。

## FFT 实现

项目没有引入第三方 FFT 库。`src/physics/fft2d.ts` 内实现 radix-2 1D FFT，并通过对每一行、每一列分别执行 1D FFT 封装成 2D FFT。`fftshiftScalar` 用于把 reciprocal-space 零频移动到 Canvas 中心。

## 核心代码位置

- `src/physics/multislice.ts`: multislice 主流程、transmission、Fresnel propagation、exit wave 和 diffraction。
- `src/physics/potential.ts`: 简化 Gaussian projected potential。
- `src/physics/crystal.ts`: preset、custom atoms 解析和周期重复晶胞。
- `src/physics/electron.ts`: relativistic electron wavelength 和教学近似 interaction constant。
- `src/physics/fft2d.ts`: FFT / IFFT / fftshift。

## 当前模型限制

- 原子势函数使用简化 Gaussian approximation。
- Gaussian potential 当前是教学单位，不是严格静电势标定。
- `spinel-like demo` 是教学示例，不是严格晶体学数据库结构。
- 暂未完整实现热散射、吸收的高精度参数化、多束动力学高精度散射因子、探针会聚角、像差和 Ewald sphere curvature。
- Zone axis 目前只按 `[001]` 直接投影，`[011]` 和 `[111]` 在 UI 中保留为 TODO。
- 结果适合用于理解 multislice 计算流程和趋势，不适合直接作为定量 TEM/STEM 仿真结果。
- 当前计算在主线程分 slice 通过 `requestAnimationFrame` 让出控制权；后续可迁移到 WebWorker、WebGPU 或 WebAssembly。

## 后续可扩展方向

- 使用 Kirkland scattering factor。
- 支持 CIF 文件导入。
- 支持任意 zone axis 投影。
- 支持 frozen phonon。
- 支持 CBED / 4D-STEM probe scan。
- 使用 WebWorker 或 WebGPU 加速。
- 与实验衍射图进行拟合。

## 验证

Vitest 覆盖了基础 FFT/IFFT 一致性、无 potential 时中心束集中、beam tilt 后中心束移动，以及厚度变化导致衍射强度分布变化。
