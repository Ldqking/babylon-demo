import React from 'react';
import { Suspense, useEffect, useRef, useState } from 'react'
import { ArcRotateCamera, Color3, Color4, DefaultRenderingPipeline, Engine, FreeCamera, HemisphericLight, Mesh, Scene, SceneLoader, StandardMaterial, Texture, Vector2, Vector3 } from '@babylonjs/core';
import CustomLoadingScreen from './scene/custom-loading-screen';
import "@babylonjs/core/Debug/debugLayer";
import "@babylonjs/inspector";
import styles from './App.module.scss'
import { initWater } from './scene/current';
import Skybox from './scene/skybox';
import FuncExample from './components/FunctionExample';
import AutoView from './components/AutoView';

const BigScreen = React.lazy(() => import('./components/BigScreen'));

function App() {
  const renderCanvas = useRef<HTMLCanvasElement>(null);
  const [loadedPercent, setLoadedPercent] = useState<number>(0);
  const [isReady, setIsReady] = useState<boolean>(false)

  const renderSceneRef = useRef<Scene>();
  const skyBoxRef = useRef<Skybox>();

  useEffect(() => {
    if (!renderSceneRef.current) init();

    return () => {
      window.removeEventListener("resize", () => renderSceneRef.current?.getEngine()?.resize());
    }
  }, [])

  function init() {
    const { current: canvas } = renderCanvas;
    if (!canvas) return;

    const engine = new Engine(canvas, true, {
      audioEngine: false,
      disableWebGL2Support: false,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: false,
      useHighPrecisionFloats: false,
      preserveDrawingBuffer: true,
      stencil: true,
    }, false);
    const scene = new Scene(engine);
    renderSceneRef.current = scene;

    window.addEventListener("resize", () => engine.resize());

    const loadingScreen = new CustomLoadingScreen("加载中!!");
    engine.loadingScreen = loadingScreen;
    engine.displayLoadingUI();

    SceneLoader.Append(
      "scene/",
      `scene.glb`,
      renderSceneRef.current,
      () => {

        const light = new HemisphericLight('light', new Vector3(0, 1, 0), scene)
        light.intensity = 2;

        skyBoxRef.current = new Skybox(scene);

        const camera = initCamera(canvas, scene)
        initWater(scene, 'FZ_JWZ_Road1_primitive1', [])
        engine.runRenderLoop(() => { scene.render(); });
        scene.executeWhenReady(async () => {
          setIsReady(true);

          if (process.env.NODE_ENV === "development") {
            // scene.debugLayer.show();
          }
        });
      }, evt => {
        let loadedPercent = 0;
        if (evt.lengthComputable) {
          loadedPercent = +(evt.loaded * 100 / evt.total).toFixed();
        } else {
          const dlCount = evt.loaded / (1024 * 1024);
          loadedPercent = Math.floor(dlCount * 100.0) / 100.0;
        }
        setLoadedPercent(loadedPercent)
      }, (scene, message, exception) => {
        console.log(scene, message, exception);
      }
    )
  }

  function initCamera(canvas: any, scene: Scene) {
    const camera = new FreeCamera("freeCamera", new Vector3(0, 50, 0));
    camera.rotation = new Vector3(0, 0, 0)
    camera.speed = 0.5;
    camera.keysUp.push(87); // "W"
    camera.keysLeft.push(65); // "A"
    camera.keysDown.push(83); // "S"
    camera.keysRight.push(68); //"D"
    camera.keysUpward.push(69); // "Q"
    camera.keysDownward.push(81); // "E"
    camera.attachControl(canvas, false);
    camera.checkCollisions = true;
    camera.minZ = 1;
    camera.maxZ = 10000;
    camera.inputs.addMouseWheel();
    camera.angularSensibility = 5000;
    (camera.inputs.attached.mousewheel as any).wheelPrecisionY = 2;
    scene.activeCamera = camera;
    scene.collisionsEnabled = true;
    return camera
  }
  function initLightingMap(scene: Scene) {
    const lightMt = scene.getMaterialByName('SHDCD_Ground_Road_001-2') as StandardMaterial;
    const lightMapTx = new Texture('./textures/lightMap.png', scene);
    lightMapTx.level = 1.1;
    [lightMt].forEach(item => {
      console.log(item)
      item.lightmapTexture = lightMapTx;
      lightMapTx.coordinatesIndex = 1;
      item.useLightmapAsShadowmap = true;
    })
  }

  function initScene(scene: Scene) {
    scene.clearColor = new Color4;
    scene.imageProcessingConfiguration.contrast = 1.5;
    scene.imageProcessingConfiguration.exposure = 1;
  }

  return (
    <div className={styles.app}>
      <div className="loading" id="loadingScreen">
        <div className="wrap">
          <div className="cube">
            <div className="side s1"></div>
            <div className="side s2"></div>
            <div className="side s3"></div>
            <div className="side s4"></div>
            <div className="side top"></div>
          </div>
        </div>
        <div className="progress-bar">
          <div className="bar">
            <div className="progress" style={{ width: `${loadedPercent / 100 * 300}px` }}></div>
          </div>
          <p className="progress-text">三维场景加载中...</p>
        </div>
      </div>
      <canvas className={styles.canvas} ref={renderCanvas} />
      {isReady ? (
        <Suspense fallback={<div>大屏组件加载中</div>}>
          <BigScreen scene={renderSceneRef.current} />
        </Suspense>
      ) : null}
    </div>
  )
}

export default App
