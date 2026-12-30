---
title: "Anaconda+Linux个人用户配置"
date: 2021-02-23
slug: conda-with-linux
categories:
    - study
tags: ["linux"]
---
### 环境变量的种类
首先是linux下环境变量的种类：
1. /etc/profile
2. /etc/environment
3. ~/.bash_profile
4. ~/.bashrc
1~2是全局变量，3~4是用户个人的变量

### 具体配置
个人用户配置方法如下：
`
vim ~/.bashrc
`

`
export PATH="/opt/anaconda/bin:$PATH"
`

刷新环境变量

`
source .bashrc 
`

检查是否起作用：

`
conda
`

### 清华源设置
清华源：(https://mirrors.tuna.tsinghua.edu.cn/help/anaconda/)[https://mirrors.tuna.tsinghua.edu.cn/help/anaconda/]

### 后记
如果说，上述环境创建好后（base），再新创建一个虚拟环境。
conda会提示进行conda init操作，等下次再连上服务器可能会发现，conda环境消失了。
这是因为conda init会把bashrc之前的环境注释掉，只需要：
1. 重新编辑.bashrc
`
vim ~/.bashrc 
`

2. 将下方的注释取消即可。

`
export PATH="/opt/anaconda/bin:$PATH"
`