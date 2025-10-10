import { useEffect, useRef } from 'react';
import {
  Engine,
  Scene,
  UniversalCamera, 
  Vector3,
  HemisphericLight,
  MeshBuilder,
  KeyboardEventTypes,
  Tools,
  StandardMaterial,
  Color3,
  ActionManager,  
  ExecuteCodeAction, 
  Animation,
  AbstractMesh,
  EasingFunction,
  CubicEase
} from '@babylonjs/core';
import '@babylonjs/core/Debug/debugLayer';
import '@babylonjs/inspector';
import { AdvancedDynamicTexture } from '@babylonjs/gui';
import '@babylonjs/loaders';
import Skybox from './SkyBox';

const BabylonScene = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new Engine(canvasRef.current, true);
    const scene = new Scene(engine);

    // 替换相机部分
    const camera = new UniversalCamera('camera1', new Vector3(0, 32, -10), scene);
    camera.attachControl(canvasRef.current, true);
    camera.setTarget(Vector3.Zero());

    // 设置相机移动速度和滚轮缩放
    camera.speed = 0.5;
    camera.angularSensibility = 1000;
    camera.inertia = 0.5;
    camera.wheelPrecision = 50; // 滚轮灵敏度
    camera.minZ = 0.1; // 最小视距
    camera.maxZ = 100; // 最大视距

    // 设置 QWEASD 键移动
    camera.keysUp = ['W'.charCodeAt(0)];    // 前进
    camera.keysDown = ['S'.charCodeAt(0)];  // 后退
    camera.keysLeft = ['A'.charCodeAt(0)];  // 左移
    camera.keysRight = ['D'.charCodeAt(0)]; // 右移
    camera.keysUpward = ['E'.charCodeAt(0)];  // 上升
    camera.keysDownward = ['Q'.charCodeAt(0)]; // 下降

    // 删除原有的键盘控制代码块
    // scene.onKeyboardObservable.add...

    // 可选：设置WASD键移动
    camera.keysUp.push('W'.charCodeAt(0));
    camera.keysDown.push('S'.charCodeAt(0));
    camera.keysLeft.push('A'.charCodeAt(0));
    camera.keysRight.push('D'.charCodeAt(0));

    // 删除原有的键盘控制部分
    scene.onKeyboardObservable.add((kbInfo) => {
      if (kbInfo.type === KeyboardEventTypes.KEYDOWN) {
        const speed = 0.1;
        switch (kbInfo.event.key) {
          case 'ArrowUp':
            camera.beta = Math.max(camera.beta - speed, camera.lowerBetaLimit);
            break;
          case 'ArrowDown':
            camera.beta = Math.min(camera.beta + speed, camera.upperBetaLimit);
            break;
          case 'ArrowLeft':
            camera.alpha -= speed;
            break;
          case 'ArrowRight':
            camera.alpha += speed;
            break;
          case 'q':
            camera.radius = Math.max(camera.radius - 1, camera.lowerRadiusLimit);
            break;
          case 'e':
            camera.radius = Math.min(camera.radius + 1, camera.upperRadiusLimit);
            break;
        }
      }
    });
    
    
    // 创建光源
    const light = new HemisphericLight('light1', new Vector3(0, 1, 0), scene);
    light.intensity = 0.7;
    
    // 创建天空盒
    new Skybox(scene);
    
    // 创建一个球体在左上角
    const sphere = MeshBuilder.CreateSphere('sphere', {
      diameter: 2,
      segments: 32
    }, scene);
    sphere.position = new Vector3(-8, 2, -8); // 左上角位置
    // 创建一个环在右下角
    const torus = MeshBuilder.CreateTorus('torus', {
      diameter: 2,
      thickness: 0.5,
      tessellation: 32
    }, scene);
    torus.position = new Vector3(8, 2, 8); // 右下角位置
    // 创建一个立方体
    const box = MeshBuilder.CreateBox('box1', { size: 2 }, scene);
    box.position.y = 1;
    // 创建光源后，添加草地
    const ground = MeshBuilder.CreateGround('ground', {
      width: 20,
      height: 20,
      subdivisions: 2
    }, scene);

    // 创建草地材质
    const groundMaterial = new StandardMaterial('groundMaterial', scene);
    groundMaterial.diffuseColor = new Color3(0.2, 0.6, 0.2); // 绿色
    groundMaterial.specularColor = new Color3(0.1, 0.1, 0.1); // 减少反光
    ground.material = groundMaterial;
    // 修改聚焦动画函数
    const focusOnMesh = (targetMesh: AbstractMesh) => {
      const camera = scene.activeCamera as UniversalCamera;
      const meshPosition = targetMesh.position.clone();
      // 计算相机的目标位置（在物体后方稍高的位置）
      const cameraPosition = new Vector3(
        meshPosition.x,
        meshPosition.y + 3,
        meshPosition.z + 8
      );
      // 创建位置动画
      const positionAnimation = new Animation(
        "cameraMove",
        "position",
        60,
        Animation.ANIMATIONTYPE_VECTOR3,
        Animation.ANIMATIONLOOPMODE_CONSTANT
      );
      positionAnimation.setKeys([
        {
          frame: 0,
          value: camera.position.clone()
        },
        {
          frame: 60,
          value: cameraPosition
        }
      ]);
      // 创建目标点动画
      const targetAnimation = new Animation(
        "cameraTarget",
        "target",
        60,
        Animation.ANIMATIONTYPE_VECTOR3,
        Animation.ANIMATIONLOOPMODE_CONSTANT
      );
      targetAnimation.setKeys([
        {
          frame: 0,
          value: camera.target.clone()
        },
        {
          frame: 60,
          value: meshPosition
        }
      ]);
      // 添加缓动效果
      const easingFunction = new CubicEase();
      easingFunction.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);
      positionAnimation.setEasingFunction(easingFunction);
      targetAnimation.setEasingFunction(easingFunction);
      // 应用动画
      camera.animations = [positionAnimation, targetAnimation];
      scene.beginAnimation(camera, 0, 60, false);
    };
    // 为所有mesh添加点击事件
    [sphere, box, torus].forEach(mesh => {
      mesh.isPickable = true;
      mesh.actionManager = new ActionManager(scene);
      mesh.actionManager.registerAction(
        new ExecuteCodeAction(
          ActionManager.OnPickTrigger,
          () => focusOnMesh(mesh)
        )
      );
    });

    // 调整立方体位置，确保在草地上方
    box.position.y = 1;
    // 开启调试器（可选）
    scene.debugLayer.show();

    // 渲染循环
    engine.runRenderLoop(() => {
      scene.render();
    });

    // 处理窗口大小变化
    window.addEventListener('resize', () => {
      engine.resize();
    });

    // 清理函数
    return () => {
      scene.dispose();
      engine.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100vh' }} />;
};

export default BabylonScene;