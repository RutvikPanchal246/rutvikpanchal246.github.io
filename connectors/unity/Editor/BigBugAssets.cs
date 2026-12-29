using System;
using System.IO;
using UnityEditor;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace BigBug.Editor
{
    internal static class BigBugAssets
    {
        private const string Folder = "Assets/BigBug";
        private const string Place = "Tools/BigBug/Place Selected Model";

        [MenuItem("Tools/BigBug/Refresh Models")]
        private static void Refresh()
        {
            if (!Directory.Exists(Folder))
            {
                Debug.Log("Import a model with BigBug MCP first. Choose this Unity project's root.");
                return;
            }
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
            Selection.activeObject = AssetDatabase.LoadAssetAtPath<DefaultAsset>(Folder);
            EditorGUIUtility.PingObject(Selection.activeObject);
        }

        [MenuItem(Place, true)]
        private static bool CanPlace()
        {
            var path = AssetDatabase.GetAssetPath(Selection.activeObject);
            return !EditorApplication.isPlayingOrWillChangePlaymode &&
                !string.IsNullOrEmpty(path) && path.StartsWith(Folder + "/", StringComparison.Ordinal) &&
                path.EndsWith(".glb", StringComparison.OrdinalIgnoreCase) &&
                AssetDatabase.LoadAssetAtPath<GameObject>(path) != null;
        }

        [MenuItem(Place)]
        private static void AddModel()
        {
            if (!CanPlace()) return;
            var model = AssetDatabase.LoadAssetAtPath<GameObject>(AssetDatabase.GetAssetPath(Selection.activeObject));
            var instance = (GameObject)PrefabUtility.InstantiatePrefab(model, SceneManager.GetActiveScene());
            if (instance == null) return;
            Undo.RegisterCreatedObjectUndo(instance, "Place BigBug model");
            Selection.activeGameObject = instance;
        }
    }
}
