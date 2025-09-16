import { Color3, FreeCamera, Mesh, Scene, Texture, Vector2, Vector3, Animation} from "@babylonjs/core";
import { WaterMaterial } from "@babylonjs/materials";

/**
 * @description 水面波纹倒影效果
 * @export
 * @param {Scene} scene
 * @param {string} waterMeshName
 * @param {string[]} renderList
 * @return {*} 
 */
export function initWater(scene: Scene, waterMeshName: string, renderList: string[]) {
  if (!scene || !waterMeshName) return;
  const waterMesh01 = scene.getMeshByName(waterMeshName) as Mesh;
  const water = new WaterMaterial("water", scene, new Vector2(1024, 1024));
  water.backFaceCulling = true;
  water.alpha = 0.8
  water.bumpTexture = new Texture("textures/waterbump.png", scene);
  water.windDirection = new Vector2(1, 1);
  water.waterColor = new Color3(0, 0, 221 / 255);
  water.colorBlendFactor = 0;
  water.windForce = -5;
  water.waveHeight = 0.05;
  water.bumpHeight = 0.05;
  water.waveLength = 0.1;
  waterMesh01.material = water;
  const skybox = scene.getMeshByName("skyBox") as Mesh;
  water.addToRenderList(skybox);

  renderList?.forEach((meshName: string) => {
    const mesh = scene.getMeshByName(meshName);
    water.addToRenderList(mesh);
  });
}

/**
 * @description clone model 以及对应骨骼和动画组
 * @export
 * @param {Scene} scene
 * @param {string} modelName
 * @param {any[]} masterAnimations
 * @param {Vector3} position
 * @return {*} 
 */
export function prepareModel(scene: Scene, modelName: string, masterAnimations: any[], position: Vector3){
  const masterSkel = scene.skeletons[0];
  const root = scene.getMeshByName("target")!; //目标mesh

  const clonePete = root.instantiateHierarchy(null, { doNotInstantiate: true }, (source: any, clone: any) => {
    clone.name = source.name;
  })!;

  clonePete.name = modelName;
  clonePete.setEnabled(true);
  clonePete.position.copyFrom(position);

  const cloneSkeleton = masterSkel.clone(modelName + ".clone");
  const map: any = {};
  const descendants = clonePete.getDescendants(false);
  for (let i = 0; i < descendants.length; i++) {
    //@ts-ignore
    if (descendants[i].subMeshes && descendants[i].skeleton) {
      //@ts-ignore
      descendants[i].skeleton = cloneSkeleton;
    }
    map[descendants[i].name] = descendants[i];
  }

  for (const bone of cloneSkeleton.bones) {
    const tf = bone.getTransformNode();
    if (tf && map[tf.name]) {
      bone.linkTransformNode(map[tf.name]);
    }
  }
  //[...scene.animationGroups];
  masterAnimations.forEach((ag) => {
    const clone = ag.clone(ag.name, (oldTarget: any) => {
      const newTarget = map[oldTarget.name];
      const newAg = modelName + "." + ag.name;

      return newTarget || oldTarget;
    });
    clone.name = modelName + "." + clone.name;
  });
  return clonePete;
}

/**
 * @description 更新模型方向
 * @export
 * @param {*} mesh
 * @param {Vector3} pointA
 * @param {Vector3} pointB
 * @param {number} [adjust]
 */
export function orientModelToDirection(mesh: any, pointA: Vector3, pointB: Vector3, adjust?: number) {
  // 确保传入的是 js 的 Vector3 对象
  if (!(pointA instanceof Vector3) || !(pointB instanceof Vector3)) {
    throw new Error('Points must be instances of Vector3');
  }

  // 计算方向向量（忽略Y轴，因为我们只关心XZ平面上的旋转）
  let direction = new Vector3(pointB.x - pointA.x, 0, pointB.z - pointA.z);
  direction.normalize(); // 归一化方向向量

  // 计算角度（相对于正X轴的逆时针方向）
  let angleInRadians = Math.atan2(direction.z, direction.x);

  // 调整角度以修正90度偏差
  angleInRadians += Math.PI / 2 + (adjust ?? 0); // 或者 angleInRadians -= Math.PI / 2;

  // 应用旋转到模型的Y轴
  mesh.getChildMeshes().forEach((m: any) => {
    //点位图标不旋转
    if (m.name.includes("POS")) return
    m.rotation.y = angleInRadians;
  })
  // // 或者
  // // 重置初始旋转角度
  // mesh.getChildren()[0].rotationQuaternion = Quaternion.Identity();
  // mesh.getChildren()[0].rotate(Axis.Y, angleInRadians);
}

/**
 * @description freeCamera聚焦
 * @export
 * @param {Scene} scene
 * @param {FreeCamera} camera
 * @param {Mesh} targetMesh
 * @param {*} [polarAngle=Math.PI / 4]
 * @param {number} [azimuthalAngle=0]
 * @param {number} [distance=300]
 * @return {*} 
 */
export function setupFixedDistanceCamera(scene: Scene, camera: FreeCamera, targetMesh: Mesh, polarAngle = Math.PI / 4, azimuthalAngle = 0, distance = 300) {
  const frameRate = 120;
  // 初始化摄像机位置
  function updatePosition() {
    if (!targetMesh.absolutePosition) return;

    // 计算新的摄像机位置
    var x = distance * Math.sin(polarAngle) * Math.cos(azimuthalAngle);
    var z = distance * Math.sin(polarAngle) * Math.sin(azimuthalAngle);
    var y = distance * Math.cos(polarAngle);

    var newPosition = new Vector3(
      targetMesh.absolutePosition.x + x,
      targetMesh.absolutePosition.y + y,
      targetMesh.absolutePosition.z + z
    );

    // 更新摄像机的位置并设置目标
    // camera.position.copyFrom(newPosition);
    // camera.setTarget(targetMesh.absolutePosition);

    let translation = targetMesh.absolutePosition ?? Vector3.Zero();
    if (camera["target"]) {
      const a = new Animation("FocusTargetAnimation", "target", frameRate, Animation.ANIMATIONTYPE_VECTOR3);
      a.setKeys([{ frame: 0, value: camera.getTarget() }, { frame: frameRate, value: translation }]);

      scene.beginDirectAnimation(camera, [a], 0, frameRate, false, 3);
    } else {
      camera.setTarget(translation);
    }

    const a = new Animation("FocusPositionAnimation", "position", frameRate, Animation.ANIMATIONTYPE_VECTOR3);
    a.setKeys([{ frame: 0, value: camera.position.clone() }, { frame: frameRate, value: newPosition }]);

    scene.beginDirectAnimation(camera, [a], 0, frameRate, false, 3);
  }

  // 第一次调用以初始化位置
  updatePosition();

  // 返回一个函数，用于在需要时更新摄像机位置
  return updatePosition;
}