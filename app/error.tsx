"use client";

import { CircleAlert, RotateCcw } from "lucide-react";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="app-error" role="alert">
      <CircleAlert aria-hidden="true" size={30} strokeWidth={1.6} />
      <h1>地图暂时没有准备好</h1>
      <p>你的设置没有丢失。可以重新加载页面；如果地图服务仍不可用，应用会继续使用地理轮廓图和参考时长。</p>
      <button type="button" onClick={reset}>
        <RotateCcw aria-hidden="true" size={17} />重新加载
      </button>
    </main>
  );
}
