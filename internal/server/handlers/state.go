package handlers

import (
	"net/http"
	"strings"

	"github.com/fengyuanluo/go-backend-template/internal/model"
	"github.com/fengyuanluo/go-backend-template/internal/op"
	"github.com/fengyuanluo/go-backend-template/internal/server/auth"
	"github.com/fengyuanluo/go-backend-template/internal/server/middleware"
	"github.com/fengyuanluo/go-backend-template/internal/server/resp"
	"github.com/fengyuanluo/go-backend-template/internal/server/router"
	"github.com/gin-gonic/gin"
)

func init() {
	router.NewGroupRouter("/api/v1/state").
		AddRoute(
			router.NewRoute("", http.MethodGet).
				Handle(getState),
		)

	router.NewGroupRouter("/api/v1/state").
		Use(middleware.Auth()).
		AddRoute(
			router.NewRoute("", http.MethodPut).
				Handle(saveState),
		)
}

// @Summary 获取应用状态
// @Description 返回分类与书签列表，若携带有效 Token 则包含私有数据
// @Tags 数据
// @Produce json
// @Success 200 {object} resp.ResponseStruct{data=model.AppState} "成功"
// @Failure 500 {object} resp.ResponseStruct "服务器错误"
// @Router /v1/state [get]
func getState(c *gin.Context) {
	includePrivate := hasValidToken(c.GetHeader("Authorization"))
	state, err := op.GetState(includePrivate)
	if err != nil {
		resp.Error(c, http.StatusInternalServerError, resp.ErrInternalServer)
		return
	}
	resp.Success(c, state)
}

// @Summary 保存应用状态
// @Description 保存完整分类与书签数据（需要认证）
// @Tags 数据
// @Accept json
// @Produce json
// @Security ApiKeyAuth
// @Param body body model.AppState true "应用状态"
// @Success 200 {object} resp.ResponseStruct{data=string} "成功"
// @Failure 400 {object} resp.ResponseStruct "请求参数错误"
// @Failure 401 {object} resp.ResponseStruct "认证失败"
// @Failure 500 {object} resp.ResponseStruct "服务器错误"
// @Router /v1/state [put]
func saveState(c *gin.Context) {
	var state model.AppState
	if err := c.ShouldBindJSON(&state); err != nil {
		resp.Error(c, http.StatusBadRequest, resp.ErrInvalidJSON)
		return
	}
	if err := op.SaveState(state); err != nil {
		resp.Error(c, http.StatusInternalServerError, resp.ErrDatabase)
		return
	}
	resp.Success(c, "state saved")
}

func hasValidToken(header string) bool {
	if header == "" {
		return false
	}
	token := strings.TrimPrefix(header, "Bearer ")
	if token == "" {
		return false
	}
	return auth.VerifyToken(token)
}
